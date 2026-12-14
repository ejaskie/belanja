import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { mapOrderFromDb } from './catalogService';
import {
  mapWithdrawalFromDb,
  DEFAULT_PLATFORM_FEE_PERCENT,
  DEFAULT_WITHDRAWAL_ADMIN_FEE,
  DEFAULT_MIN_WITHDRAWAL,
} from './walletService';
import { deleteCoverByUrl, deleteProductFileByPath } from './storageService';

export const DEFAULT_PLATFORM_SETTINGS = {
  siteName: 'belanja.cv',
  announcementBanner: '',
  maintenanceMode: false,
  platformFeePercent: DEFAULT_PLATFORM_FEE_PERCENT,
  withdrawalAdminFee: DEFAULT_WITHDRAWAL_ADMIN_FEE,
  minWithdrawalAmount: DEFAULT_MIN_WITHDRAWAL,
  supportEmail: 'support@belanja.cv',
  supportWhatsapp: '6281234567890',
};

function mapSettingsFromDb(data) {
  if (!data) return DEFAULT_PLATFORM_SETTINGS;

  return {
    siteName: data.site_name || DEFAULT_PLATFORM_SETTINGS.siteName,
    announcementBanner: data.announcement_banner || '',
    maintenanceMode: Boolean(data.maintenance_mode),
    platformFeePercent: Number(
      data.platform_fee_percent ?? DEFAULT_PLATFORM_FEE_PERCENT
    ),
    withdrawalAdminFee: Number(
      data.withdrawal_admin_fee ?? DEFAULT_WITHDRAWAL_ADMIN_FEE
    ),
    minWithdrawalAmount: Number(
      data.min_withdrawal_amount ?? DEFAULT_MIN_WITHDRAWAL
    ),
    supportEmail:
      data.support_email || DEFAULT_PLATFORM_SETTINGS.supportEmail,
    supportWhatsapp:
      data.support_whatsapp || DEFAULT_PLATFORM_SETTINGS.supportWhatsapp,
  };
}

export async function checkIsAdmin(userId) {
  if (!userId || !isSupabaseConfigured || !supabase) {
    return false;
  }

  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return false;
  }

  return Boolean(data?.user_id);
}

export async function fetchPlatformSettings() {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_PLATFORM_SETTINGS;
  }

  const { data, error } = await supabase
    .from('platform_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_PLATFORM_SETTINGS;
  }

  return mapSettingsFromDb(data);
}

export async function updatePlatformSettings(nextSettings) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const feePercent = Math.min(
    50,
    Math.max(0, Number(nextSettings.platformFeePercent) || 0)
  );
  const adminFee = Math.max(
    0,
    Math.floor(Number(nextSettings.withdrawalAdminFee) || 0)
  );
  const minWithdrawal = Math.max(
    10000,
    Math.floor(
      Number(nextSettings.minWithdrawalAmount) || DEFAULT_MIN_WITHDRAWAL
    )
  );

  const cleanSupportEmail = (
    nextSettings.supportEmail || DEFAULT_PLATFORM_SETTINGS.supportEmail
  ).trim();
  const cleanSupportWhatsapp = String(
    nextSettings.supportWhatsapp || DEFAULT_PLATFORM_SETTINGS.supportWhatsapp
  )
    .replace(/[^0-9]/g, '')
    .trim();

  const basePayload = {
    id: 1,
    site_name: (nextSettings.siteName || 'belanja.cv').trim(),
    announcement_banner: (nextSettings.announcementBanner || '').trim(),
    maintenance_mode: Boolean(nextSettings.maintenanceMode),
    platform_fee_percent: feePercent,
    withdrawal_admin_fee: adminFee,
    min_withdrawal_amount: minWithdrawal,
    updated_at: new Date().toISOString(),
  };

  const fullPayload = {
    ...basePayload,
    support_email: cleanSupportEmail,
    support_whatsapp: cleanSupportWhatsapp,
  };

  let { data, error } = await supabase
    .from('platform_settings')
    .upsert(fullPayload)
    .select()
    .single();

  if (
    error &&
    /support_email|support_whatsapp/i.test(error.message || '')
  ) {
    const retry = await supabase
      .from('platform_settings')
      .upsert(basePayload)
      .select()
      .single();

    if (retry.error) throw retry.error;

    return {
      ...mapSettingsFromDb(retry.data),
      supportEmail: cleanSupportEmail,
      supportWhatsapp: cleanSupportWhatsapp,
    };
  }

  if (error) throw error;

  return mapSettingsFromDb(data);
}

export async function fetchAdminOperationsData() {
  if (!isSupabaseConfigured || !supabase) {
    return { orders: [], withdrawals: [] };
  }

  const [ordersRes, withdrawalsRes] = await Promise.all([
    supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('withdrawals')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  if (ordersRes.error) throw ordersRes.error;
  if (withdrawalsRes.error) throw withdrawalsRes.error;

  return {
    orders: (ordersRes.data || []).map(mapOrderFromDb),
    withdrawals: (withdrawalsRes.data || []).map(mapWithdrawalFromDb),
  };
}

/**
 * Membekukan / menyelesaikan status sengketa pada transaksi tertentu
 */
export async function adminSetOrderDispute({
  orderId,
  disputeStatus, // 'disputed' | 'resolved_released' | 'refunded' | 'none'
  reason = '',
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const allowed = ['disputed', 'resolved_released', 'refunded', 'none'];
  if (!allowed.includes(disputeStatus)) {
    throw new Error('Status sengketa tidak valid.');
  }

  const cleanReason = String(reason || '').trim();
  if (disputeStatus === 'disputed' && !cleanReason) {
    throw new Error('Tuliskan alasan pembekuan transaksi terlebih dahulu.');
  }

  const payload = {
    dispute_status: disputeStatus,
    dispute_reason: disputeStatus === 'none' ? '' : cleanReason,
    disputed_at:
      disputeStatus === 'disputed' ? new Date().toISOString() : null,
  };

  const { data, error } = await supabase
    .from('orders')
    .update(payload)
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  return mapOrderFromDb(data);
}

export async function adminModerateProduct({
  productId,
  status, // 'approved' | 'rejected' | 'pending_review'
  note = '',
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  if (!['approved', 'rejected', 'pending_review'].includes(status)) {
    throw new Error('Status moderasi tidak valid.');
  }

  const cleanNote = String(note || '').trim();
  if (status === 'rejected' && !cleanNote) {
    throw new Error('Tuliskan alasan penolakan produk untuk kreator.');
  }

  const { data, error } = await supabase
    .from('products')
    .update({
      moderation_status: status,
      moderation_note: status === 'approved' ? '' : cleanNote,
      moderated_at: new Date().toISOString(),
    })
    .eq('id', productId)
    .select('id, moderation_status, moderation_note, moderated_at')
    .single();

  if (error) throw error;

  return {
    id: data.id,
    moderationStatus: data.moderation_status,
    moderationNote: data.moderation_note || '',
    moderatedAt: data.moderated_at || null,
  };
}

export async function adminDeleteProduct(product) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', product.id);

  if (error) throw error;

  await Promise.all([
    deleteCoverByUrl(product.coverUrl),
    deleteProductFileByPath(product.filePath),
  ]);
}

export async function adminSetProductVisibility(productId, nextVisibility) {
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

export async function adminProcessWithdrawal({ withdrawalId, action, note }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const { data, error } = await supabase.rpc('process_withdrawal_admin', {
    p_withdrawal_id: withdrawalId,
    p_action: action,
    p_note: note || '',
  });

  if (error) {
    throw new Error(error.message || 'Gagal memproses pengajuan withdrawal.');
  }

  return mapWithdrawalFromDb(data);
}