import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const COVER_BUCKET = 'product-covers';
export const PRODUCT_FILES_BUCKET = 'product-files';

export const MAX_COVER_SIZE_MB = 5;
export const MAX_PRODUCT_FILE_SIZE_MB = 25;

const ALLOWED_COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractFormatFromFilename(filename = '') {
  const parts = String(filename).trim().split('.');
  if (parts.length < 2) return 'FILE';
  const ext = parts.pop().toUpperCase();
  return ext.slice(0, 8) || 'FILE';
}

function sanitizeFileName(name = 'file') {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function validateCoverFile(file) {
  if (!file) return 'Pilih file gambar cover terlebih dahulu.';
  if (!ALLOWED_COVER_TYPES.includes(file.type)) {
    return 'Format gambar cover harus JPG, PNG, atau WEBP.';
  }
  const maxBytes = MAX_COVER_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Ukuran gambar cover maksimal ${MAX_COVER_SIZE_MB} MB.`;
  }
  return null;
}

export function validateProductFile(file) {
  if (!file) return 'Pilih file produk digital yang akan dijual.';
  if (file.size <= 0) return 'File produk kosong atau tidak valid.';
  const maxBytes = MAX_PRODUCT_FILE_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Ukuran file produk maksimal ${MAX_PRODUCT_FILE_SIZE_MB} MB.`;
  }
  return null;
}

export async function uploadCoverImage(file, userId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage belum terhubung.');
  }

  const err = validateCoverFile(file);
  if (err) throw new Error(err);

  const safeName = sanitizeFileName(file.name);
  const path = `${userId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Gagal mengunggah gambar cover.');
  }

  const { data } = supabase.storage.from(COVER_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadProductFile(file, userId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage belum terhubung.');
  }

  const err = validateProductFile(file);
  if (err) throw new Error(err);

  const safeName = sanitizeFileName(file.name);
  const filePath = `${userId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_FILES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/octet-stream',
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Gagal mengunggah file produk.');
  }

  return {
    filePath,
    fileName: file.name,
    fileSize: formatFileSize(file.size),
    format: extractFormatFromFilename(file.name),
  };
}

export async function deleteCoverByUrl(coverUrl) {
  if (!coverUrl || !isSupabaseConfigured || !supabase) return;

  const marker = `/storage/v1/object/public/${COVER_BUCKET}/`;
  const idx = coverUrl.indexOf(marker);
  if (idx === -1) return;

  const storagePath = decodeURIComponent(coverUrl.slice(idx + marker.length));
  if (!storagePath) return;

  await supabase.storage.from(COVER_BUCKET).remove([storagePath]);
}

export async function deleteProductFileByPath(filePath) {
  if (!filePath || !isSupabaseConfigured || !supabase) return;
  await supabase.storage.from(PRODUCT_FILES_BUCKET).remove([filePath]);
}

function triggerBrowserDownload(url, fileName) {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Unduhan langsung untuk Kreator pemilik file & Admin kurasi (membutuhkan sesi login)
 */
export async function downloadProductFile(filePath, downloadFileName) {
  if (!filePath) {
    throw new Error('Path file produk tidak tersedia.');
  }
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage belum terhubung.');
  }

  const cleanFileName =
    downloadFileName || filePath.split('/').pop() || 'produk-digital';

  // Signed URL berdurasi singkat (120 detik) dengan attachment disposition
  const { data: signedData, error: signedError } = await supabase.storage
    .from(PRODUCT_FILES_BUCKET)
    .createSignedUrl(filePath, 120, {
      download: cleanFileName,
    });

  if (!signedError && signedData?.signedUrl) {
    triggerBrowserDownload(signedData.signedUrl, cleanFileName);
    return;
  }

  const { data: blobData, error: downloadError } = await supabase.storage
    .from(PRODUCT_FILES_BUCKET)
    .download(filePath);

  if (downloadError || !blobData) {
    throw new Error(
      downloadError?.message ||
        signedError?.message ||
        'Akses ditolak: hanya pemilik file, Admin, atau pembeli sah yang dapat mengunduh.'
    );
  }

  const blobUrl = URL.createObjectURL(blobData);
  triggerBrowserDownload(blobUrl, cleanFileName);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

/**
 * Verifikasi bukti transaksi (Invoice + Email Pembeli) sebelum mengunduh file
 */
export async function verifyAndDownloadPurchasedFile({
  orderId,
  buyerEmail,
  fallbackProduct,
}) {
  const cleanOrderId = String(orderId || '').trim();
  const cleanEmail = String(buyerEmail || '').trim();

  if (!cleanOrderId || !cleanEmail) {
    throw new Error('Nomor Invoice dan Email Pembeli wajib diisi.');
  }

  if (!isSupabaseConfigured || !supabase) {
    if (fallbackProduct?.filePath) {
      await downloadProductFile(
        fallbackProduct.filePath,
        fallbackProduct.fileName ||
          `${fallbackProduct.slug}.${String(
            fallbackProduct.format || 'zip'
          ).toLowerCase()}`
      );
      return fallbackProduct;
    }
    throw new Error('Supabase belum terhubung.');
  }

  // 1. Validasi kombinasi Invoice + Email di database via RPC SECURITY DEFINER
  const { data: verified, error: rpcError } = await supabase.rpc(
    'verify_order_for_download',
    {
      p_order_id: cleanOrderId,
      p_buyer_email: cleanEmail,
    }
  );

  if (rpcError || !verified?.filePath) {
    throw new Error(
      rpcError?.message || 'Bukti pembelian tidak valid atau file tidak ditemukan.'
    );
  }

  const cleanFileName =
    verified.fileName ||
    `${verified.productId || 'produk'}.${String(
      verified.format || 'zip'
    ).toLowerCase()}`;

  // 2. Jika Edge Function penandatangan URL tersedia, gunakan untuk bucket private penuh
  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke(
      'sign-purchase-download',
      {
        body: {
          orderId: cleanOrderId,
          buyerEmail: cleanEmail,
        },
      }
    );

    if (!fnError && fnData?.signedUrl) {
      triggerBrowserDownload(fnData.signedUrl, cleanFileName);
      return verified;
    }
  } catch {
    // Lanjut ke fallback Storage jika Edge Function belum dideploy
  }

  // 3. Fallback Storage client
  await downloadProductFile(verified.filePath, cleanFileName);
  return verified;
}