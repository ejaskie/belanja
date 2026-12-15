import { useState } from 'react';
import {
  X,
  QrCode,
  CheckCircle2,
  Download,
  Mail,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Receipt,
  Star,
  Send,
} from 'lucide-react';
import { formatRupiah } from '../data/mockCatalog';
import { verifyAndDownloadPurchasedFile } from '../services/storageService';
import {
  submitVerifiedProductReview,
  maskBuyerEmail,
} from '../services/reviewService';

export default function CheckoutDrawer({
  product,
  onClose,
  onConfirmOrder,
  onReviewSubmitted,
}) {
  const [mode, setMode] = useState('buy'); // 'buy' | 'claim'
  const [buyerEmail, setBuyerEmail] = useState('');
  const [step, setStep] = useState('qris'); // 'qris' | 'paid'
  const [processing, setProcessing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedInv, setCopiedInv] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // State klaim ulang unduhan via Invoice + Email
  const [claimInvoice, setClaimInvoice] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimSuccess, setClaimSuccess] = useState('');

  // State rating & ulasan setelah pembelian sukses
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittedReview, setSubmittedReview] = useState(null);
  const [reviewError, setReviewError] = useState('');

  if (!product) return null;

  const handleSimulatePay = async (e) => {
    e.preventDefault();
    if (processing) return;

    const cleanEmail = buyerEmail.trim();
    if (!cleanEmail) {
      setErrorMsg('Masukkan email pembeli untuk pengiriman akses file.');
      return;
    }

    setProcessing(true);
    setErrorMsg('');

    try {
      const orderPayload = {
        id: `INV-${Math.floor(100000 + Math.random() * 900000)}`,
        productId: product.id,
        productTitle: product.title,
        creatorUsername: product.creatorUsername,
        buyerEmail: cleanEmail,
        amount: Number(product.price),
        method: 'QRIS',
      };

      const savedOrder = await onConfirmOrder(orderPayload);
      setConfirmedOrder(savedOrder || orderPayload);
      setStep('paid');
    } catch (err) {
      setErrorMsg(
        err.message || 'Gagal memverifikasi transaksi ke database. Coba lagi.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = async () => {
    if (downloading || !confirmedOrder) return;
    setDownloading(true);
    setErrorMsg('');
    try {
      await verifyAndDownloadPurchasedFile({
        orderId: confirmedOrder.id,
        buyerEmail: confirmedOrder.buyerEmail,
        fallbackProduct: product,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memverifikasi akses unduhan file.');
    } finally {
      setDownloading(false);
    }
  };

  const handleClaimRedownload = async (e) => {
    e.preventDefault();
    if (downloading) return;
    setDownloading(true);
    setErrorMsg('');
    setClaimSuccess('');
    try {
      const verified = await verifyAndDownloadPurchasedFile({
        orderId: claimInvoice,
        buyerEmail: claimEmail,
        fallbackProduct: null,
      });
      setClaimSuccess(
        `Invoice ${verified.orderId} terverifikasi! Mengunduh "${verified.productTitle}"...`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Invoice atau email tidak cocok.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSendReview = async (e) => {
    e.preventDefault();
    if (submittingReview || !confirmedOrder) return;

    setSubmittingReview(true);
    setReviewError('');
    try {
      const created = await submitVerifiedProductReview({
        orderId: confirmedOrder.id,
        productId: product.id,
        buyerEmail: confirmedOrder.buyerEmail,
        rating,
        comment: reviewComment,
      });
      setSubmittedReview(created);
      onReviewSubmitted?.(created);
    } catch (err) {
      setReviewError(err.message || 'Gagal menyimpan ulasan produk.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCopyInvoice = () => {
    if (!confirmedOrder?.id) return;
    navigator.clipboard?.writeText(confirmedOrder.id);
    setCopiedInv(true);
    setTimeout(() => setCopiedInv(false), 1800);
  };

  const handleClose = () => {
    setMode('buy');
    setBuyerEmail('');
    setStep('qris');
    setErrorMsg('');
    setConfirmedOrder(null);
    setClaimInvoice('');
    setClaimEmail('');
    setClaimSuccess('');
    setRating(5);
    setHoverRating(0);
    setReviewComment('');
    setSubmittedReview(null);
    setReviewError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-[#F6F4EF] dark:bg-[#111114] border-l border-zinc-200 dark:border-zinc-800 h-full flex flex-col justify-between overflow-y-auto">
        {/* Header */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase text-[#E05A3A]">
                Instant QRIS Checkout
              </div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {product.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 border border-zinc-300 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Switcher Beli Baru vs Klaim Unduhan Ulang */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('buy');
                setErrorMsg('');
              }}
              className={`py-1.5 px-2.5 text-[11px] font-mono border transition-colors ${
                mode === 'buy'
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
              }`}
            >
              Beli via QRIS
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('claim');
                setErrorMsg('');
              }}
              className={`py-1.5 px-2.5 text-[11px] font-mono border transition-colors ${
                mode === 'claim'
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
              }`}
            >
              Sudah Bayar? Unduh Ulang
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 flex-1">
          {errorMsg && (
            <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'claim' ? (
            <form onSubmit={handleClaimRedownload} className="space-y-4">
              <div className="p-3.5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16161A] space-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                <div className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  VERIFIKASI BUKTI PEMBAYARAN
                </div>
                <p>
                  Masukkan Nomor Invoice (
                  <span className="font-mono">INV-XXXXXX</span>) dan email yang
                  digunakan saat pembelian untuk membuka kembali akses unduhan
                  terenkripsi.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Nomor Invoice *
                </label>
                <div className="relative">
                  <Receipt className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={claimInvoice}
                    onChange={(e) =>
                      setClaimInvoice(e.target.value.toUpperCase())
                    }
                    placeholder="INV-123456"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email Pembeli *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
                  />
                </div>
              </div>

              {claimSuccess && (
                <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs text-[#2D6247] dark:text-[#7BD4A6] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{claimSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={downloading}
                className="w-full py-3 px-4 bg-[#3D7A5A] hover:bg-[#316449] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>
                  {downloading
                    ? 'Memverifikasi & Mengunduh...'
                    : 'Verifikasi & Unduh File'}
                </span>
              </button>
            </form>
          ) : step === 'qris' ? (
            <form onSubmit={handleSimulatePay} className="space-y-4">
              <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16161A] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>Penjual</span>
                  <span className="text-zinc-900 dark:text-zinc-100">
                    @{product.creatorUsername}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>Format File</span>
                  <span className="text-zinc-900 dark:text-zinc-100">
                    {product.format} ({product.fileSize})
                  </span>
                </div>
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Total Bayar QRIS
                  </span>
                  <span className="text-lg font-mono font-bold text-[#E05A3A] tabular-nums">
                    {formatRupiah(product.price)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email Pembeli (Untuk Bukti & Akses File) *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
                  />
                </div>
              </div>

              {/* Simulasi Kode QRIS */}
              <div className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16161A] flex flex-col items-center text-center space-y-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  Scan QRIS (Mode Simulasi)
                </div>
                <div className="w-40 h-40 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
                  <QrCode className="w-28 h-28 text-zinc-900 dark:text-zinc-100 stroke-[1.5]" />
                </div>
                <p className="text-[11px] text-zinc-500 max-w-xs">
                  Klik tombol di bawah untuk mensimulasikan pembayaran QRIS
                  berhasil dan mencatat transaksi ke database.
                </p>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3 px-4 bg-[#E05A3A] hover:bg-[#c94b2d] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi Pembayaran...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Simulasi Bayar QRIS Sekarang</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 border border-[#3D7A5A] bg-[#3D7A5A]/10 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#2D6247] dark:text-[#7BD4A6]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Pembayaran QRIS Terverifikasi!</span>
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-300">
                  Simpan Nomor Invoice{' '}
                  <strong className="font-mono">{confirmedOrder?.id}</strong>{' '}
                  untuk mengakses ulang unduhan file kapan saja.
                </p>
              </div>

              <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16161A] space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">No. Invoice</span>
                  <button
                    type="button"
                    onClick={handleCopyInvoice}
                    className="inline-flex items-center gap-1 font-semibold text-zinc-900 dark:text-zinc-100 hover:text-[#E05A3A]"
                  >
                    <span>{confirmedOrder?.id}</span>
                    {copiedInv ? (
                      <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Pembeli</span>
                  <span className="truncate max-w-[200px]">
                    {confirmedOrder?.buyerEmail}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Nominal</span>
                  <span>{formatRupiah(product.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Status Escrow</span>
                  <span className="text-amber-600 dark:text-amber-400">
                    Ditahan 1×36 Jam
                  </span>
                </div>
              </div>

              {product.filePath ? (
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="w-full py-3 px-4 bg-[#3D7A5A] hover:bg-[#316449] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloading
                      ? 'Menyiapkan Tautan Unduhan...'
                      : `Unduh File (${product.fileName || product.format})`}
                  </span>
                </button>
              ) : (
                <div className="p-3 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 text-center">
                  Produk demo ini tidak memiliki lampiran file fisik di Storage.
                </div>
              )}

              {/* Widget Bintang 1-5 & Ulasan Pembeli Terverifikasi */}
              <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16161A] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase font-semibold text-zinc-900 dark:text-zinc-100">
                    Beri Rating & Ulasan Produk
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    Tampil sebagai {maskBuyerEmail(confirmedOrder?.buyerEmail)}
                  </span>
                </div>

                {submittedReview ? (
                  <div className="p-3 border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 space-y-1.5 text-xs">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= submittedReview.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      ))}
                      <span className="ml-1 font-mono text-[11px] text-[#3D7A5A] dark:text-[#6CC094]">
                        Ulasan Terkirim!
                      </span>
                    </div>
                    <p className="text-zinc-800 dark:text-zinc-200">
                      <span className="font-mono font-semibold">
                        {submittedReview.maskedEmail}:
                      </span>{' '}
                      {submittedReview.comment}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSendReview} className="space-y-3">
                    {/* Pemilih Bintang 1-5 */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const active = (hoverRating || rating) >= starVal;
                        return (
                          <button
                            key={starVal}
                            type="button"
                            onMouseEnter={() => setHoverRating(starVal)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(starVal)}
                            aria-label={`Beri ${starVal} bintang`}
                            className="p-1 transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                active
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-zinc-300 dark:text-zinc-700'
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 text-xs font-mono text-zinc-500">
                        {rating}/5 Bintang
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      required
                      maxLength={400}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Tulis pengalamanmu setelah mengunduh file ini (contoh: wah produknya bagus dan rapi)..."
                      className="w-full p-2.5 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
                    />

                    {reviewError && (
                      <div className="text-[11px] text-[#E05A3A]">
                        {reviewError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full py-2 px-3 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {submittingReview
                          ? 'Mengirim Ulasan...'
                          : 'Kirim Ulasan Terverifikasi'}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-500 text-center">
          Akses file terverifikasi invoice • Perlindungan escrow 1×36 jam
        </div>
      </div>
    </div>
  );
}