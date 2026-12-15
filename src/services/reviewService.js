import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * Menyensor email pembeli: adrian@gmail.com -> Adr****@gmail.com
 */
export function maskBuyerEmail(email = '') {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean.includes('@')) return 'Pem****@email.com';
  const [localPart, domainPart] = clean.split('@');
  const visible = localPart.slice(0, Math.min(3, localPart.length));
  const capitalized =
    visible.charAt(0).toUpperCase() + visible.slice(1).toLowerCase();
  return `${capitalized}****@${domainPart}`;
}

function mapReviewRow(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    creatorUsername: row.creator_username,
    maskedEmail: row.masked_email,
    rating: Number(row.rating || 5),
    comment: row.comment || '',
    isHidden: Boolean(row.is_hidden),
    createdAt: row.created_at,
  };
}

/**
 * Mengambil seluruh ulasan terverifikasi untuk 1 produk
 */
export async function fetchProductReviews(productId) {
  if (!productId || !isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('product_reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('is_hidden', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Gagal memuat ulasan produk:', error.message);
    return [];
  }

  return (data || []).map(mapReviewRow);
}

/**
 * Mengambil ringkasan rata-rata rating & jumlah ulasan seluruh produk (untuk katalog/kartu)
 * Output: { [productId]: { average: 4.9, count: 12 } }
 */
export async function fetchAllRatingSummaries() {
  if (!isSupabaseConfigured || !supabase) {
    return {};
  }

  const { data, error } = await supabase
    .from('product_reviews')
    .select('product_id, rating')
    .eq('is_hidden', false);

  if (error) {
    console.warn('Gagal memuat ringkasan rating:', error.message);
    return {};
  }

  const grouped = {};
  for (const row of data || []) {
    const pid = row.product_id;
    if (!grouped[pid]) {
      grouped[pid] = { sum: 0, count: 0 };
    }
    grouped[pid].sum += Number(row.rating || 0);
    grouped[pid].count += 1;
  }

  const result = {};
  for (const [pid, stats] of Object.entries(grouped)) {
    result[pid] = {
      average: Number((stats.sum / stats.count).toFixed(1)),
      count: stats.count,
    };
  }
  return result;
}

/**
 * Mengirim ulasan terverifikasi berdasarkan Invoice + Email Pembeli
 */
export async function submitVerifiedProductReview({
  orderId,
  productId,
  buyerEmail,
  rating,
  comment,
}) {
  const cleanOrderId = String(orderId || '').trim().toUpperCase();
  const cleanEmail = String(buyerEmail || '').trim().toLowerCase();
  const cleanComment = String(comment || '').trim();
  const numericRating = Number(rating);

  if (!cleanOrderId || !cleanEmail) {
    throw new Error('Nomor invoice dan email pembeli wajib diisi.');
  }
  if (numericRating < 1 || numericRating > 5) {
    throw new Error('Pilih rating bintang 1 sampai 5.');
  }
  if (cleanComment.length < 3) {
    throw new Error('Ulasan teks minimal 3 karakter.');
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      id: `local-${Date.now()}`,
      orderId: cleanOrderId,
      productId,
      maskedEmail: maskBuyerEmail(cleanEmail),
      rating: numericRating,
      comment: cleanComment,
      createdAt: new Date().toISOString(),
    };
  }

  const { data, error } = await supabase.rpc('submit_verified_review', {
    p_order_id: cleanOrderId,
    p_product_id: productId,
    p_buyer_email: cleanEmail,
    p_rating: numericRating,
    p_comment: cleanComment,
  });

  if (error) {
    if (error.message?.includes('duplicate key') || error.code === '23505') {
      throw new Error('Invoice ini sudah pernah mengirimkan ulasan.');
    }
    throw new Error(error.message || 'Gagal mengirim ulasan produk.');
  }

  return mapReviewRow(data);
}