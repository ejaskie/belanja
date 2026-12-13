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

export async function downloadProductFile(filePath, downloadFileName) {
  if (!filePath) {
    throw new Error('Path file produk tidak tersedia.');
  }
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase Storage belum terhubung.');
  }

  const cleanFileName = downloadFileName || filePath.split('/').pop() || 'produk-digital';

  // 1. Buat Signed URL dengan header attachment agar browser langsung mengunduh file
  const { data: signedData, error: signedError } = await supabase.storage
    .from(PRODUCT_FILES_BUCKET)
    .createSignedUrl(filePath, 300, {
      download: cleanFileName,
    });

  if (!signedError && signedData?.signedUrl) {
    const link = document.createElement('a');
    link.href = signedData.signedUrl;
    link.download = cleanFileName;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // 2. Fallback: unduh langsung sebagai Blob jika signed URL dibatasi
  const { data: blobData, error: downloadError } = await supabase.storage
    .from(PRODUCT_FILES_BUCKET)
    .download(filePath);

  if (downloadError || !blobData) {
    throw new Error(
      downloadError?.message ||
        signedError?.message ||
        'Gagal mengunduh file produk dari penyimpanan.'
    );
  }

  const blobUrl = URL.createObjectURL(blobData);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = cleanFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}