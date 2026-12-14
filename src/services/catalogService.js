import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  HOLD_DURATION_MS,
  DEFAULT_PLATFORM_FEE_PERCENT,
} from './walletService';

function formatRelativeTime(isoString) {
  if (!isoString) return 'Baru saja';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

function mapProductFromDb(row) {
  return {
    id: row.id,
    slug: row.slug,
    creatorUsername: row.creator_username,
    title: row.title,
    summary: row.summary,
    price: Number(row.price),
    category: row.category,
    format: row.format,
    fileSize: row.file_size,
    fileName: row.file_name || null,
    filePath: row.file_path || null,
    coverUrl: row.cover_url || null,
    visibility: row.visibility,
    salesCount: Number(row.sales_count || 0),
    createdAt: row.created_at ? row.created_at.slice(0, 10) : '2026-12-12',
    artworkStyle: row.artwork_style || 'grid',
    accent: row.accent || 'terracotta',
    deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
    moderationStatus: row.moderation_status || 'approved',
    moderationNote: row.moderation_note || '',
    moderatedAt: row.moderated_at || null,
    licenseAccepted: Boolean(row.license_accepted),
  };
}

export function mapOrderFromDb(row) {
  const createdMs = row.created_at
    ? new Date(row.created_at).getTime()
    : Date.now();
  const defaultAvailableAt = new Date(createdMs + HOLD_DURATION_MS).toISOString();

  const amount = Number(row.amount || 0);
  const platformFee = Number(row.platform_fee || 0);
  const netAmount =
    row.net_amount != null
      ? Number(row.net_amount)
      : Math.max(0, amount - platformFee);

  return {
    id: row.id,
    productId: row.product_id,
    productTitle: row.product_title,
    creatorUsername: row.creator_username,
    buyerEmail: row.buyer_email,
    amount,
    platformFee,
    netAmount,
    method: row.method || 'QRIS',
    disputeStatus: row.dispute_status || 'none', // 'none' | 'disputed' | 'resolved_released' | 'refunded'
    disputeReason: row.dispute_reason || '',
    disputedAt: row.disputed_at || null,
    createdAt: row.created_at || new Date(createdMs).toISOString(),
    availableAt: row.available_at || defaultAvailableAt,
    time: formatRelativeTime(row.created_at),
  };
}

export async function fetchCatalogSnapshot() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      source: 'local',
      creators: [],
      products: [],
    };
  }

  const [creatorsRes, productsRes] = await Promise.all([
    supabase.from('creators').select('*').order('name', { ascending: true }),
    supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  if (creatorsRes.error) throw creatorsRes.error;
  if (productsRes.error) throw productsRes.error;

  return {
    source: 'supabase',
    creators: creatorsRes.data || [],
    products: (productsRes.data || []).map(mapProductFromDb),
  };
}

export async function fetchCreatorOrders(creatorUsername) {
  if (!isSupabaseConfigured || !supabase || !creatorUsername) {
    return [];
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('creator_username', creatorUsername)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.warn('Gagal mengambil pesanan kreator:', error.message);
    return [];
  }

  return data.map(mapOrderFromDb);
}

export async function createProductInDb(product) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung. Silakan login terlebih dahulu.');
  }

  const payload = {
    id: product.id,
    slug: product.slug,
    creator_username: product.creatorUsername,
    title: product.title,
    summary: product.summary,
    price: product.price,
    category: product.category,
    format: product.format,
    file_size: product.fileSize,
    file_name: product.fileName || null,
    file_path: product.filePath || null,
    cover_url: product.coverUrl || null,
    visibility: product.visibility,
    sales_count: 0,
    artwork_style: product.artworkStyle || 'grid',
    accent: product.accent || 'terracotta',
    deliverables: product.deliverables,
    moderation_status: 'pending_review',
    moderation_note: '',
    license_accepted: Boolean(product.licenseAccepted),
  };

  const { data, error } = await supabase
    .from('products')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return mapProductFromDb(data);
}

export async function updateProductInDb(productId, updates) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const payload = {
    title: updates.title,
    summary: updates.summary,
    price: updates.price,
    category: updates.category,
    format: updates.format,
    file_size: updates.fileSize,
    file_name: updates.fileName ?? null,
    file_path: updates.filePath ?? null,
    cover_url: updates.coverUrl ?? null,
    visibility: updates.visibility,
    deliverables: updates.deliverables,
  };

  if (updates.licenseAccepted !== undefined) {
    payload.license_accepted = Boolean(updates.licenseAccepted);
  }

  if (updates.moderationStatus !== undefined) {
    payload.moderation_status = updates.moderationStatus;
  }

  if (updates.moderationNote !== undefined) {
    payload.moderation_note = updates.moderationNote;
  }

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', productId)
    .select()
    .single();

  if (error) throw error;
  return mapProductFromDb(data);
}

export async function deleteProductInDb(productId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);

  if (error) throw error;
}

export async function updateProductVisibilityInDb(productId, nextVisibility) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const { data, error } = await supabase
    .from('products')
    .update({ visibility: nextVisibility })
    .eq('id', productId)
    .select('visibility')
    .single();

  if (error) throw error;
  return data.visibility;
}

export async function createOrderInDb(
  order,
  feePercent = DEFAULT_PLATFORM_FEE_PERCENT
) {
  const nowIso = new Date().toISOString();
  const availableAtIso = new Date(Date.now() + HOLD_DURATION_MS).toISOString();

  const orderId =
    order.id || `INV-${Math.floor(100000 + Math.random() * 900000)}`;
  const productId = order.productId || order.product_id || '';
  const productTitle =
    order.productTitle || order.product_title || 'Produk Digital';
  const creatorUsername =
    order.creatorUsername || order.creator_username || '';
  const buyerEmail = (order.buyerEmail || order.buyer_email || '').trim();
  const grossAmount = Number(order.amount ?? order.price ?? 0);
  const method = order.method || 'QRIS';

  const platformFee = Math.round((grossAmount * Number(feePercent)) / 100);
  const netAmount = Math.max(0, grossAmount - platformFee);

  const enrichedOrder = {
    id: orderId,
    productId,
    productTitle,
    creatorUsername,
    buyerEmail,
    amount: grossAmount,
    platformFee,
    netAmount,
    method,
    disputeStatus: 'none',
    disputeReason: '',
    disputedAt: null,
    createdAt: nowIso,
    availableAt: availableAtIso,
    time: 'Baru saja',
  };

  if (!isSupabaseConfigured || !supabase) {
    return enrichedOrder;
  }

  // Gunakan RPC SECURITY DEFINER agar insert + RETURNING * tidak terblokir RLS SELECT
  const { data, error } = await supabase.rpc('create_order_checkout', {
    p_id: orderId,
    p_product_id: productId,
    p_product_title: productTitle,
    p_creator_username: creatorUsername,
    p_buyer_email: buyerEmail,
    p_amount: grossAmount,
    p_method: method,
  });

  if (error) {
    throw new Error(error.message || 'Gagal mencatat transaksi ke database.');
  }

  return data ? mapOrderFromDb(data) : enrichedOrder;
}