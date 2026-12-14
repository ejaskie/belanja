import { useState, useRef } from 'react';
import {
  Globe,
  Lock,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Store,
  ImagePlus,
  FileUp,
  X,
  FileCheck2,
  Pencil,
  Trash2,
  Save,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { CATEGORIES, formatRupiah } from '../data/mockCatalog';
import {
  createCreatorProfile,
  sanitizeUsername,
} from '../services/authService';
import {
  MAX_COVER_SIZE_MB,
  MAX_PRODUCT_FILE_SIZE_MB,
  formatFileSize,
  extractFormatFromFilename,
  validateCoverFile,
  validateProductFile,
  uploadCoverImage,
  uploadProductFile,
  deleteCoverByUrl,
  deleteProductFileByPath,
} from '../services/storageService';
import {
  isOrderSettled,
  formatHoldCountdown,
  formatUnlockDate,
  DEFAULT_PLATFORM_FEE_PERCENT,
} from '../services/walletService';
import WalletPanel from '../components/WalletPanel';

export default function CreatorStudio({
  session,
  currentCreator,
  onCreatorCreated,
  products,
  orders,
  withdrawals,
  platformSettings,
  onWithdrawalCreated,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onToggleVisibility,
  onOpenPrivatePage,
  onSelectCreator,
}) {
  const feePercent = Number(
    platformSettings?.platformFeePercent ?? DEFAULT_PLATFORM_FEE_PERCENT
  );

  // State onboarding profil kreator
  const [setupName, setSetupName] = useState('');
  const [setupUsername, setSetupUsername] = useState('');
  const [setupRole, setSetupRole] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);

  // State mode edit produk
  const [editingProduct, setEditingProduct] = useState(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // State form produk
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('99000');
  const [category, setCategory] = useState('Design & UI');
  const [summary, setSummary] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [licenseAccepted, setLicenseAccepted] = useState(false);

  // File states
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');
  const [productFile, setProductFile] = useState(null);

  const formRef = useRef(null);
  const coverInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [uploadStage, setUploadStage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [publishedNotice, setPublishedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  if (!session) return null;

  if (!currentCreator) {
    const handleCompleteProfile = async (e) => {
      e.preventDefault();
      if (setupLoading) return;
      setSetupLoading(true);
      setErrorNotice('');
      try {
        const created = await createCreatorProfile({
          userId: session.user.id,
          username: setupUsername,
          name: setupName,
          role: setupRole,
        });
        onCreatorCreated(created);
      } catch (err) {
        setErrorNotice(err.message || 'Gagal membuat profil etalase.');
      } finally {
        setSetupLoading(false);
      }
    };

    return (
      <main className="max-w-md mx-auto px-4 py-12 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[#E05A3A]">
            Langkah Terakhir Sebelum Berjualan
          </div>
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Atur Tautan Etalase Kamu
          </h1>
          <p className="text-xs text-zinc-500">
            Login sebagai {session.user.email}. Klaim username unik untuk halaman toko kamu.
          </p>
        </div>

        {errorNotice && (
          <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        <form
          onSubmit={handleCompleteProfile}
          className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-4"
        >
          <div className="space-y-1">
            <label className="block text-xs font-medium">
              Nama Kreator / Toko *
            </label>
            <input
              type="text"
              required
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              placeholder="Contoh: Studio Karya"
              className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">
              Username Etalase *
            </label>
            <div className="flex items-center border border-zinc-300 dark:border-zinc-700">
              <span className="px-3 py-2 text-xs font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-900 border-r border-zinc-300 dark:border-zinc-700">
                belanja.cv/@
              </span>
              <input
                type="text"
                required
                value={setupUsername}
                onChange={(e) =>
                  setSetupUsername(sanitizeUsername(e.target.value))
                }
                placeholder="username"
                className="w-full px-3 py-2 text-sm font-mono bg-transparent"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">
              Deskripsi Singkat Keahlian
            </label>
            <input
              type="text"
              value={setupRole}
              onChange={(e) => setSetupRole(e.target.value)}
              placeholder="Contoh: Product Designer & Educator"
              className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700"
            />
          </div>

          <button
            type="submit"
            disabled={setupLoading}
            className="w-full py-2.5 px-4 bg-[#E05A3A] text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Store className="w-4 h-4" />
            <span>
              {setupLoading ? 'Menyimpan...' : 'Aktifkan Etalase Sekarang'}
            </span>
          </button>
        </form>
      </main>
    );
  }

  const revokeBlobIfNeeded = (url) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const resetFormToCreateMode = () => {
    revokeBlobIfNeeded(coverPreviewUrl);
    setEditingProduct(null);
    setRemoveExistingCover(false);
    setTitle('');
    setPrice('99000');
    setCategory('Design & UI');
    setSummary('');
    setVisibility('public');
    setLicenseAccepted(false);
    setCoverFile(null);
    setCoverPreviewUrl('');
    setProductFile(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleStartEdit = (product) => {
    revokeBlobIfNeeded(coverPreviewUrl);
    setErrorNotice('');
    setPublishedNotice('');
    setConfirmDeleteId(null);

    setEditingProduct(product);
    setRemoveExistingCover(false);
    setTitle(product.title);
    setPrice(String(product.price));
    setCategory(product.category);
    setSummary(product.summary || '');
    setVisibility(product.visibility);
    setLicenseAccepted(Boolean(product.licenseAccepted));
    setCoverFile(null);
    setCoverPreviewUrl(product.coverUrl || '');
    setProductFile(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';

    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCover = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const err = validateCoverFile(file);
    if (err) {
      setErrorNotice(err);
      e.target.value = '';
      return;
    }

    setErrorNotice('');
    revokeBlobIfNeeded(coverPreviewUrl);
    setRemoveExistingCover(false);
    setCoverFile(file);
    setCoverPreviewUrl(URL.createObjectURL(file));
  };

  const clearCover = () => {
    revokeBlobIfNeeded(coverPreviewUrl);
    setCoverFile(null);
    setCoverPreviewUrl('');
    if (editingProduct?.coverUrl) {
      setRemoveExistingCover(true);
    }
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleSelectProductFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const err = validateProductFile(file);
    if (err) {
      setErrorNotice(err);
      e.target.value = '';
      return;
    }

    setErrorNotice('');
    setProductFile(file);
    // Wajib centang ulang pernyataan lisensi setiap kali file baru dipilih
    setLicenseAccepted(false);
  };

  const clearProductFile = () => {
    setProductFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const myProducts = products.filter(
    (p) => p.creatorUsername === currentCreator.username
  );

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    if (!licenseAccepted) {
      setErrorNotice(
        'Centang pernyataan keaslian & hak distribusi produk digital terlebih dahulu.'
      );
      return;
    }

    if (!editingProduct) {
      const fileCheck = validateProductFile(productFile);
      if (fileCheck) {
        setErrorNotice(fileCheck);
        return;
      }
    }

    setIsSubmitting(true);
    setErrorNotice('');

    try {
      if (editingProduct) {
        let nextCoverUrl = editingProduct.coverUrl || null;

        if (coverFile) {
          setUploadStage('Mengunggah gambar cover baru...');
          nextCoverUrl = await uploadCoverImage(coverFile, session.user.id);
          if (editingProduct.coverUrl) {
            await deleteCoverByUrl(editingProduct.coverUrl);
          }
        } else if (removeExistingCover && editingProduct.coverUrl) {
          setUploadStage('Menghapus gambar cover lama...');
          await deleteCoverByUrl(editingProduct.coverUrl);
          nextCoverUrl = null;
        }

        let nextFilePath = editingProduct.filePath || null;
        let nextFileName = editingProduct.fileName || null;
        let nextFileSize = editingProduct.fileSize;
        let nextFormat = editingProduct.format;

        if (productFile) {
          setUploadStage('Mengunggah file produk baru...');
          const uploadedFile = await uploadProductFile(
            productFile,
            session.user.id
          );
          if (editingProduct.filePath) {
            await deleteProductFileByPath(editingProduct.filePath);
          }
          nextFilePath = uploadedFile.filePath;
          nextFileName = uploadedFile.fileName;
          nextFileSize = uploadedFile.fileSize;
          nextFormat = uploadedFile.format;
        }

        const nextTitle = title.trim();
        const nextPrice = Math.max(5000, Number(price) || 50000);
        const nextSummary =
          summary.trim() ||
          `File digital (${nextFileName || nextFormat}) siap unduh instan setelah pembayaran QRIS.`;

        // Reset status ke pending_review apabila ada perubahan file/konten atau pengajuan ulang dari status ditolak
        const hasContentChanged =
          Boolean(coverFile) ||
          removeExistingCover ||
          Boolean(productFile) ||
          nextTitle !== editingProduct.title ||
          nextSummary !== (editingProduct.summary || '') ||
          nextPrice !== Number(editingProduct.price) ||
          category !== editingProduct.category;

        const currentModStatus = editingProduct.moderationStatus || 'approved';
        const nextModerationStatus =
          hasContentChanged || currentModStatus === 'rejected'
            ? 'pending_review'
            : currentModStatus;
        const nextModerationNote =
          nextModerationStatus === 'pending_review'
            ? ''
            : editingProduct.moderationNote || '';

        setUploadStage('Menyimpan perubahan...');
        await onUpdateProduct(editingProduct.id, {
          title: nextTitle,
          summary: nextSummary,
          price: nextPrice,
          category,
          format: nextFormat,
          fileSize: nextFileSize,
          fileName: nextFileName,
          filePath: nextFilePath,
          coverUrl: nextCoverUrl,
          visibility,
          licenseAccepted: true,
          moderationStatus: nextModerationStatus,
          moderationNote: nextModerationNote,
          deliverables: nextFileName
            ? [
                `File asli: ${nextFileName} (${nextFileSize})`,
                'Akses unduhan instan otomatis setelah QRIS terverifikasi',
              ]
            : editingProduct.deliverables,
        });

        resetFormToCreateMode();
        setPublishedNotice(
          nextModerationStatus === 'pending_review'
            ? `Perubahan pada "${nextTitle}" disimpan dan masuk antrean kurasi ulang Admin sebelum tayang.`
            : `Perubahan pada "${nextTitle}" berhasil disimpan.`
        );
        setTimeout(() => setPublishedNotice(''), 4500);
      } else {
        let uploadedCoverUrl = null;
        if (coverFile) {
          setUploadStage('Mengunggah gambar cover...');
          uploadedCoverUrl = await uploadCoverImage(coverFile, session.user.id);
        }

        setUploadStage('Mengunggah file produk...');
        const uploadedFile = await uploadProductFile(
          productFile,
          session.user.id
        );

        setUploadStage('Menyimpan produk ke katalog...');
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const newProduct = {
          id: `prd-${Date.now()}`,
          slug: `${slug}-${Math.floor(10 + Math.random() * 89)}`,
          creatorUsername: currentCreator.username,
          title: title.trim(),
          summary:
            summary.trim() ||
            `File digital (${uploadedFile.fileName}) siap unduh instan setelah pembayaran QRIS.`,
          price: Math.max(5000, Number(price) || 50000),
          category,
          format: uploadedFile.format,
          fileSize: uploadedFile.fileSize,
          fileName: uploadedFile.fileName,
          filePath: uploadedFile.filePath,
          coverUrl: uploadedCoverUrl,
          visibility,
          licenseAccepted: true,
          moderationStatus: 'pending_review',
          moderationNote: '',
          salesCount: 0,
          createdAt: new Date().toISOString().slice(0, 10),
          artworkStyle: 'grid',
          accent: currentCreator.accent || 'terracotta',
          deliverables: [
            `File asli: ${uploadedFile.fileName} (${uploadedFile.fileSize})`,
            'Akses unduhan instan otomatis setelah QRIS terverifikasi',
          ],
        };

        await onAddProduct(newProduct);

        resetFormToCreateMode();
        setPublishedNotice(
          visibility === 'public'
            ? 'Produk & file berhasil diunggah. Menunggu kurasi Admin sebelum tampil di Beranda Publik.'
            : `Produk & file tersimpan sebagai Private Link (/s/${newProduct.slug}) dan menunggu persetujuan kurasi Admin.`
        );
        setTimeout(() => setPublishedNotice(''), 5000);
      }
    } catch (err) {
      setErrorNotice(err.message || 'Gagal menyimpan produk.');
    } finally {
      setIsSubmitting(false);
      setUploadStage('');
    }
  };

  const handleConfirmDelete = async (product) => {
    if (deletingId) return;
    setDeletingId(product.id);
    setErrorNotice('');
    try {
      await onDeleteProduct(product);
      if (editingProduct?.id === product.id) {
        resetFormToCreateMode();
      }
      setConfirmDeleteId(null);
      setPublishedNotice(`Produk "${product.title}" berhasil dihapus.`);
      setTimeout(() => setPublishedNotice(''), 4000);
    } catch (err) {
      setErrorNotice(err.message || 'Gagal menghapus produk.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggle = async (productId) => {
    if (togglingId) return;
    setTogglingId(productId);
    setErrorNotice('');
    try {
      await onToggleVisibility(productId);
    } catch (err) {
      setErrorNotice(err.message || 'Gagal memperbarui status visibilitas.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Creator Studio • {currentCreator.name}
          </h1>
          <p className="text-[11px] sm:text-xs font-mono text-zinc-500 dark:text-zinc-400 break-words">
            Login sebagai {session.user.email} • Fee Platform: {feePercent}% per transaksi
          </p>
        </div>

        <button
          onClick={() => onSelectCreator(currentCreator.username)}
          className="px-3.5 py-2 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <span>Lihat Etalase Publik Saya</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* PANEL SALDO BERSIH PENJUAL, ESCROW 1x36 JAM & PENARIKAN DANA */}
      <WalletPanel
        orders={orders}
        withdrawals={withdrawals}
        platformSettings={platformSettings}
        onWithdrawalCreated={onWithdrawalCreated}
      />

      {publishedNotice && (
        <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs font-medium text-[#2D6247] dark:text-[#7BD4A6] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{publishedNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs font-medium text-[#E05A3A] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Tambah / Edit Produk */}
        <form
          ref={formRef}
          onSubmit={handleSubmitForm}
          className={`lg:col-span-5 p-4 sm:p-5 border bg-white dark:bg-[#141417] space-y-4 h-fit transition-colors ${
            editingProduct
              ? 'border-[#E05A3A]'
              : 'border-zinc-200 dark:border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-mono uppercase tracking-wider truncate ${
                editingProduct
                  ? 'text-[#E05A3A] font-semibold'
                  : 'text-zinc-500'
              }`}
            >
              {editingProduct
                ? `Edit Produk • /s/${editingProduct.slug}`
                : 'Terbitkan Produk Baru'}
            </span>

            {editingProduct ? (
              <button
                type="button"
                onClick={resetFormToCreateMode}
                className="px-2 py-1 text-[11px] font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-400 shrink-0"
              >
                Batal Edit
              </button>
            ) : (
              <span className="text-[11px] font-mono text-zinc-400 shrink-0">
                Max File {MAX_PRODUCT_FILE_SIZE_MB}MB
              </span>
            )}
          </div>

          {/* 1. Gambar Cover */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <label className="font-medium text-zinc-700 dark:text-zinc-300">
                Gambar Cover Produk
              </label>
              <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                JPG/PNG/WEBP • Maks {MAX_COVER_SIZE_MB} MB
              </span>
            </div>

            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectCover}
              className="hidden"
            />

            {coverPreviewUrl ? (
              <div className="relative h-36 border border-zinc-300 dark:border-zinc-700 overflow-hidden bg-zinc-900">
                <img
                  src={coverPreviewUrl}
                  alt="Preview cover"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 text-[10px] font-mono bg-black/80 text-zinc-200 border border-zinc-700 max-w-[75%] truncate">
                  {coverFile
                    ? `${coverFile.name} (${formatFileSize(coverFile.size)})`
                    : 'Cover saat ini'}
                </div>
                <div className="absolute top-2 right-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="px-2 py-1 text-[10px] font-mono bg-black/80 text-white border border-zinc-700 hover:border-white"
                  >
                    Ganti
                  </button>
                  <button
                    type="button"
                    onClick={clearCover}
                    title="Hapus gambar cover"
                    className="p-1 bg-black/80 text-white border border-zinc-700 hover:bg-[#E05A3A]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="w-full h-24 border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors flex flex-col items-center justify-center gap-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <ImagePlus className="w-5 h-5" />
                <span className="text-xs font-medium">
                  Pilih Gambar Cover (Rasio 16:9 disarankan)
                </span>
              </button>
            )}
          </div>

          {/* 2. File Produk Digital */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <label className="font-medium text-zinc-700 dark:text-zinc-300">
                {editingProduct
                  ? 'Ganti File Produk (Opsional)'
                  : 'File Produk yang Dijual *'}
              </label>
              <span className="font-mono text-[11px] text-[#E05A3A] shrink-0">
                Maks {MAX_PRODUCT_FILE_SIZE_MB} MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleSelectProductFile}
              className="hidden"
            />

            {productFile ? (
              <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileCheck2 className="w-4 h-4 text-[#3D7A5A] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {productFile.name}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {extractFormatFromFilename(productFile.name)} •{' '}
                      {formatFileSize(productFile.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearProductFile}
                  className="p-1 text-zinc-500 hover:text-[#E05A3A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : editingProduct ? (
              <div className="p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono text-zinc-700 dark:text-zinc-300 truncate">
                    File aktif:{' '}
                    {editingProduct.fileName ||
                      `${editingProduct.slug}.${editingProduct.format.toLowerCase()}`}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500">
                    {editingProduct.format} • {editingProduct.fileSize}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 text-[11px] font-mono border border-zinc-300 dark:border-zinc-700 hover:border-[#E05A3A] text-zinc-700 dark:text-zinc-200 shrink-0"
                >
                  Ganti File
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 px-3 border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-[#E05A3A] transition-colors flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-300"
              >
                <FileUp className="w-4 h-4 text-[#E05A3A]" />
                <span>Pilih File Digital (.zip, .pdf, .fig, .xlsx, dll.)</span>
              </button>
            )}
          </div>

          {/* 3. Judul Produk */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Judul Produk *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Template Portofolio Notion Minimalis"
              className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
            />
          </div>

          {/* 4. Harga & Kategori */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Harga (IDR)
              </label>
              <input
                type="number"
                min="5000"
                step="1000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              >
                {CATEGORIES.slice(1).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 5. Deskripsi Singkat */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Deskripsi Singkat
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan manfaat utama dan isi file yang diterima pembeli..."
              className="w-full px-3 py-2 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
            />
          </div>

          {/* 6. Visibilitas */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Mode Distribusi & Visibilitas
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`p-3 text-left border transition-colors space-y-1 ${
                  visibility === 'public'
                    ? 'border-[#3D7A5A] bg-[#3D7A5A]/10'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <Globe className="w-3.5 h-3.5 text-[#3D7A5A] shrink-0" />
                  <span>Publik (Beranda)</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Tampil di Beranda Utama setelah disetujui kurasi Admin.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setVisibility('private')}
                className={`p-3 text-left border transition-colors space-y-1 ${
                  visibility === 'private'
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Private Link</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Hanya lewat link /s/:slug & halaman profil setelah kurasi.
                </p>
              </button>
            </div>
          </div>

          {/* 7. Pernyataan Hak Cipta & Kepatuhan Konten */}
          <label className="p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111114] flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={licenseAccepted}
              onChange={(e) => setLicenseAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#E05A3A] shrink-0"
            />
            <span className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              Saya menyatakan bahwa file digital ini adalah karya asli saya atau saya memiliki hak distribusi komersial yang sah, bebas malware/bajakan/konten ilegal, serta bersedia melalui proses kurasi Admin sebelum tayang.
            </span>
          </label>

          <div className="flex items-center gap-2">
            {editingProduct && (
              <button
                type="button"
                onClick={resetFormToCreateMode}
                className="px-4 py-2.5 text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-300"
              >
                Batal
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !licenseAccepted}
              className="flex-1 py-2.5 px-4 bg-[#E05A3A] hover:bg-[#c94b2d] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              {editingProduct ? (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span>
                    {isSubmitting
                      ? uploadStage || 'Menyimpan...'
                      : 'Simpan & Ajukan Kurasi'}
                  </span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>
                    {isSubmitting
                      ? uploadStage || 'Mengunggah...'
                      : 'Upload & Ajukan Kurasi'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Tabel Manajemen Produk & Buku Kas QRIS */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-zinc-500">
                Produk Saya @{currentCreator.username} ({myProducts.length} item)
              </span>
            </div>

            {myProducts.length > 0 ? (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {myProducts.map((item) => {
                  const isBeingEdited = editingProduct?.id === item.id;
                  const isConfirmingDelete = confirmDeleteId === item.id;
                  const modStatus = item.moderationStatus || 'approved';

                  return (
                    <div
                      key={item.id}
                      className={`p-4 flex flex-col gap-3 transition-colors ${
                        isBeingEdited ? 'bg-[#E05A3A]/5' : ''
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          {item.coverUrl && (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              className="w-14 h-10 object-cover border border-zinc-200 dark:border-zinc-800 shrink-0"
                            />
                          )}
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100 truncate">
                                {item.title}
                              </span>

                              {modStatus === 'pending_review' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold border border-amber-600/60 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                  <Clock className="w-3 h-3" />
                                  <span>MENUNGGU KURASI</span>
                                </span>
                              )}

                              {modStatus === 'approved' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>DISETUJUI</span>
                                </span>
                              )}

                              {modStatus === 'rejected' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold border border-[#E05A3A]/60 bg-[#E05A3A]/10 text-[#E05A3A]">
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>DITOLAK KURASI</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
                              <span>{formatRupiah(item.price)}</span>
                              <span>•</span>
                              <span>
                                {item.format} ({item.fileSize})
                              </span>
                              <span>•</span>
                              <span>{item.salesCount} terjual</span>
                              <span>•</span>
                              <button
                                onClick={() => onOpenPrivatePage(item.slug)}
                                className="text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] underline"
                              >
                                /s/{item.slug}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleToggle(item.id)}
                            disabled={togglingId === item.id}
                            title="Ubah visibilitas Publik / Private Link"
                            className={`px-2.5 py-1.5 text-xs font-mono border flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                              item.visibility === 'public'
                                ? 'border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]'
                                : 'border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {item.visibility === 'public' ? (
                              <>
                                <Globe className="w-3.5 h-3.5" />
                                <span>
                                  {togglingId === item.id ? '...' : 'Publik'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>
                                  {togglingId === item.id ? '...' : 'Private'}
                                </span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            title="Edit detail produk"
                            className={`px-2.5 py-1.5 text-xs font-mono border flex items-center gap-1 transition-colors ${
                              isBeingEdited
                                ? 'border-[#E05A3A] bg-[#E05A3A] text-white'
                                : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-300'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {!isConfirmingDelete && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Hapus produk"
                              className="p-1.5 border border-zinc-300 dark:border-zinc-700 text-zinc-500 hover:border-[#E05A3A] hover:text-[#E05A3A] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {modStatus === 'rejected' && item.moderationNote && (
                        <div className="p-2.5 border border-[#E05A3A]/50 bg-[#E05A3A]/10 text-[11px] font-mono text-[#E05A3A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <span>
                            Catatan Admin: {item.moderationNote}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="underline font-semibold self-start sm:self-auto shrink-0"
                          >
                            Perbaiki & Ajukan Ulang
                          </button>
                        </div>
                      )}

                      {isConfirmingDelete && (
                        <div className="p-2.5 border border-[#E05A3A]/60 bg-[#E05A3A]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-zinc-800 dark:text-zinc-200">
                            Hapus permanen produk dan file dari penyimpanan?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={deletingId === item.id}
                              className="px-2.5 py-1 font-mono border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(item)}
                              disabled={deletingId === item.id}
                              className="px-2.5 py-1 font-mono bg-[#E05A3A] text-white font-semibold disabled:opacity-50"
                            >
                              {deletingId === item.id
                                ? 'Menghapus...'
                                : 'Ya, Hapus'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-zinc-500">
                Belum ada produk di etalase kamu. Gunakan formulir di samping untuk mengunggah produk pertama.
              </div>
            )}
          </div>

          {/* Buku Kas Transaksi QRIS dengan Indikator Fee Platform & Hold 1x36 Jam */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-zinc-500">
                Transaksi QRIS Masuk ({orders.length})
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                Potongan {feePercent}% • Hold 36 jam
              </span>
            </div>

            {orders.length > 0 ? (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {orders.map((ord) => {
                  const settled = isOrderSettled(ord.availableAt);

                  return (
                    <div
                      key={ord.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {ord.productTitle}
                        </div>
                        <div className="font-mono text-zinc-500">
                          {ord.id} • {ord.buyerEmail} • {ord.time}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-400">
                          Harga {formatRupiah(ord.amount)} − Fee{' '}
                          {formatRupiah(ord.platformFee)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {settled ? (
                          <span className="px-2 py-0.5 text-[11px] font-mono border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]">
                            Tersedia
                          </span>
                        ) : (
                          <span
                            title={`Otomatis cair pada ${formatUnlockDate(
                              ord.availableAt
                            )}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono border border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                          >
                            <Clock className="w-3 h-3" />
                            <span>
                              Ditahan ({formatHoldCountdown(ord.availableAt)})
                            </span>
                          </span>
                        )}

                        <div
                          className={`font-mono font-semibold tabular-nums ${
                            settled
                              ? 'text-[#3D7A5A] dark:text-[#6CC094]'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          +{formatRupiah(ord.netAmount)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-zinc-500">
                Belum ada transaksi masuk untuk produk kamu.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}