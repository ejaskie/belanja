import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Lock,
  Globe,
  CheckCircle2,
  Link2,
  Check,
  ShoppingBag,
  Clock,
  ShieldAlert,
  Star,
  MessageSquarePlus,
  Send,
  AlertCircle,
} from 'lucide-react';
import ProductCover from '../components/ProductCover';
import { formatRupiah } from '../data/mockCatalog';
import {
  fetchProductReviews,
  submitVerifiedProductReview,
} from '../services/reviewService';

export default function PrivateLinkPage({
  product,
  creator,
  isLoading,
  onSelectCreator,
  onBackHome,
  onBuy,
}) {
  const [copied, setCopied] = useState(false);

  // Daftar ulasan terverifikasi
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Form tulis ulasan susulan via No. Invoice + Email
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [invNumber, setInvNumber] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    let active = true;
    if (!product?.id) return;

    setLoadingReviews(true);
    fetchProductReviews(product.id)
      .then((list) => {
        if (active) setReviews(list);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [product?.id]);

  const ratingStats = useMemo(() => {
    if (!reviews.length) return { average: null, count: 0 };
    const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
    return {
      average: (total / reviews.length).toFixed(1),
      count: reviews.length,
    };
  }, [reviews]);

  if (!product && isLoading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-xs font-mono text-zinc-500">
          Memuat detail produk dari database...
        </p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-zinc-500">Tautan produk tidak ditemukan.</p>
        <button
          onClick={onBackHome}
          className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Kembali ke Beranda
        </button>
      </main>
    );
  }

  const modStatus = product.moderationStatus || 'approved';
  const isApproved = modStatus === 'approved';
  const isPendingReview = modStatus === 'pending_review';
  const isRejected = modStatus === 'rejected';

  const handleCopy = () => {
    navigator.clipboard?.writeText(
      `${window.location.origin}/s/${product.slug}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const created = await submitVerifiedProductReview({
        orderId: invNumber,
        productId: product.id,
        buyerEmail,
        rating,
        comment,
      });

      setReviews((prev) => [created, ...prev]);
      setInvNumber('');
      setBuyerEmail('');
      setRating(5);
      setComment('');
      setShowReviewForm(false);
      setReviewSuccess('Terima kasih! Ulasan terverifikasi kamu sudah tayang.');
      setTimeout(() => setReviewSuccess(''), 4500);
    } catch (err) {
      setReviewError(err.message || 'Gagal memverifikasi ulasan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5 overflow-x-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => onSelectCreator(product.creatorUsername)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Lihat semua etalase @{product.creatorUsername}</span>
        </button>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border ${
            product.visibility === 'private'
              ? 'border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]'
          }`}
        >
          {product.visibility === 'private' ? (
            <>
              <Lock className="w-3 h-3 shrink-0" /> Unlisted / Private Link
            </>
          ) : (
            <>
              <Globe className="w-3 h-3 shrink-0" /> Katalog Publik
            </>
          )}
        </span>
      </div>

      {/* Peringatan Jika Produk Belum Lolos Kurasi Admin */}
      {isPendingReview && (
        <div className="p-3.5 border border-amber-600/60 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold font-mono">
              PRODUK DALAM PROSES KURASI ADMIN
            </div>
            <p className="text-amber-700 dark:text-amber-300/90">
              Produk ini baru saja diunggah atau diperbarui oleh kreator dan
              sedang diperiksa kelayakan kontennya. Pembelian QRIS akan terbuka
              otomatis setelah disetujui Admin.
            </p>
          </div>
        </div>
      )}

      {isRejected && (
        <div className="p-3.5 border border-[#E05A3A]/60 bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold font-mono">
              PRODUK TIDAK TERSEDIA UNTUK DIBELI
            </div>
            <p>
              Produk ini belum memenuhi standar kurasi platform sehingga
              transaksi pembayaran dinonaktifkan sementara.
            </p>
          </div>
        </div>
      )}

      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
          <div className="h-56 md:h-64">
            <ProductCover
              coverUrl={product.coverUrl}
              title={product.title}
              format={product.format}
              accent={product.accent}
            />
          </div>

          <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2 text-xs font-mono text-zinc-500">
            <div className="flex justify-between gap-2">
              <span className="shrink-0">Slug Tautan</span>
              <span className="text-zinc-900 dark:text-zinc-100 truncate">
                /s/{product.slug}
              </span>
            </div>
            {product.fileName && (
              <div className="flex justify-between gap-2">
                <span className="shrink-0">Nama File</span>
                <span className="text-zinc-900 dark:text-zinc-100 truncate max-w-[160px]">
                  {product.fileName}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Ukuran Paket</span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {product.fileSize}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Terjual</span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {product.salesCount} transaksi
              </span>
            </div>
            {ratingStats.count > 0 && (
              <div className="flex justify-between">
                <span>Rating Pembeli</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  ★ {ratingStats.average} ({ratingStats.count} ulasan)
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-7 p-4 sm:p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => onSelectCreator(product.creatorUsername)}
                className="text-xs font-mono text-[#E05A3A] hover:underline"
              >
                @{product.creatorUsername} • {creator?.name}
              </button>
              <span className="text-xs font-mono text-zinc-500">
                {product.category}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100 leading-snug break-words">
                {product.title}
              </h1>

              {ratingStats.count > 0 && (
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {ratingStats.average}
                  </span>
                  <span>({ratingStats.count} ulasan pembeli terverifikasi)</span>
                </div>
              )}
            </div>

            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {product.summary}
            </p>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-mono uppercase text-zinc-500">
                Rincian File & Akses
              </div>
              <ul className="space-y-2">
                {(product.deliverables || []).map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#3D7A5A] shrink-0 mt-0.5" />
                    <span className="break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-zinc-500">Harga Akses Penuh</div>
              <div className="text-2xl font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {formatRupiah(product.price)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-3.5 py-2.5 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-300 flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3D7A5A] shrink-0" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>

              {isApproved ? (
                <button
                  onClick={() => onBuy(product)}
                  className="px-5 py-2.5 text-xs font-semibold bg-[#E05A3A] hover:bg-[#c94b2d] text-white transition-colors flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Beli Instan via QRIS</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 text-xs font-mono font-semibold border border-zinc-300 dark:border-zinc-700 text-zinc-400 cursor-not-allowed flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>
                    {isPendingReview
                      ? 'Menunggu Kurasi Admin'
                      : 'Tidak Tersedia'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION ULASAN PEMBELI TERVERIFIKASI */}
      <section className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-mono uppercase text-zinc-500">
              Ulasan Pembeli Terverifikasi
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {ratingStats.count > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1 text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{ratingStats.average} / 5.0</span>
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    ({ratingStats.count} ulasan)
                  </span>
                </>
              ) : (
                <span className="text-xs font-normal text-zinc-500">
                  Belum ada ulasan untuk produk ini
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowReviewForm((v) => !v);
              setReviewError('');
            }}
            className="px-3 py-1.5 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 flex items-center gap-1.5"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>
              {showReviewForm
                ? 'Tutup Form Ulasan'
                : 'Sudah Beli? Tulis Ulasan'}
            </span>
          </button>
        </div>

        {reviewSuccess && (
          <div className="m-4 p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs text-[#2D6247] dark:text-[#7BD4A6] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{reviewSuccess}</span>
          </div>
        )}

        {/* Form Tulis Ulasan Susulan (Verifikasi Invoice + Email) */}
        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111114] space-y-3"
          >
            <div className="text-[11px] font-mono text-zinc-500">
              Masukkan No. Invoice & Email pembelian untuk mengirim rating. Email
              akan otomatis disensor di publik (contoh:{' '}
              <span className="text-zinc-800 dark:text-zinc-200">
                Adr****@gmail.com
              </span>
              ).
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={invNumber}
                onChange={(e) => setInvNumber(e.target.value.toUpperCase())}
                placeholder="No. Invoice (contoh: INV-123456)"
                className="px-3 py-2 text-xs font-mono bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="Email yang dipakai saat membeli"
                className="px-3 py-2 text-xs bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>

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
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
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
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tulis ulasan kamu tentang kualitas file produk ini..."
              className="w-full p-2.5 text-xs bg-white dark:bg-[#16161A] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
            />

            {reviewError && (
              <div className="text-xs text-[#E05A3A] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#E05A3A] hover:bg-[#c94b2d] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting ? 'Memverifikasi...' : 'Kirim Ulasan Produk'}
              </span>
            </button>
          </form>
        )}

        {/* Daftar Ulasan */}
        {loadingReviews ? (
          <div className="p-6 text-center text-xs font-mono text-zinc-500">
            Memuat ulasan pembeli...
          </div>
        ) : reviews.length > 0 ? (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-zinc-300 dark:text-zinc-700'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-mono border border-[#3D7A5A]/40 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]">
                      Pembeli Terverifikasi
                    </span>
                  </div>

                  <span className="text-[11px] font-mono text-zinc-400">
                    {new Date(rev.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed break-words">
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {rev.maskedEmail}:
                  </span>{' '}
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-zinc-500">
            Jadilah pembeli pertama yang memberikan ulasan untuk produk ini.
          </div>
        )}
      </section>
    </main>
  );
}