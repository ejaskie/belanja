import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  ExternalLink,
  Link2,
  Check,
  Globe,
  Lock,
  PackageOpen,
  Star,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';

export default function CreatorStorefront({
  creator,
  creators,
  products,
  ratingMap = {},
  onSelectCreator,
  onOpenPrivatePage,
  onBackHome,
  onBuy,
}) {
  const [visibilityFilter, setVisibilityFilter] = useState('all'); // 'all' | 'public' | 'private'
  const [copiedStore, setCopiedStore] = useState(false);

  // Hanya tampilkan produk yang sudah disetujui kurasi Admin di etalase publik
  const creatorProducts = useMemo(() => {
    if (!creator) return [];
    return products.filter(
      (p) =>
        p.creatorUsername === creator.username &&
        (p.moderationStatus || 'approved') === 'approved'
    );
  }, [products, creator]);

  // Hitung rata-rata rating keseluruhan kreator dari seluruh produknya
  const creatorRatingStats = useMemo(() => {
    let weightedSum = 0;
    let totalReviews = 0;

    for (const p of creatorProducts) {
      const info = ratingMap[p.id];
      if (info && info.count > 0) {
        weightedSum += info.average * info.count;
        totalReviews += info.count;
      }
    }

    if (totalReviews === 0) return null;
    return {
      average: (weightedSum / totalReviews).toFixed(1),
      count: totalReviews,
    };
  }, [creatorProducts, ratingMap]);

  if (!creator) return null;

  const publicItems = creatorProducts.filter((p) => p.visibility === 'public');
  const privateItems = creatorProducts.filter((p) => p.visibility === 'private');

  const visibleProducts = creatorProducts.filter((p) => {
    if (visibilityFilter === 'public') return p.visibility === 'public';
    if (visibilityFilter === 'private') return p.visibility === 'private';
    return true;
  });

  const handleCopyProfile = () => {
    navigator.clipboard?.writeText(
      `${window.location.origin}/@${creator.username}`
    );
    setCopiedStore(true);
    setTimeout(() => setCopiedStore(false), 1800);
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 overflow-x-hidden">
      {/* Top Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Kembali ke Beranda Publik</span>
        </button>

        {/* Quick Switch Between Creators */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
          {creators.map((c) => (
            <button
              key={c.username}
              onClick={() => {
                setVisibilityFilter('all');
                onSelectCreator(c.username);
              }}
              className={`px-2.5 py-1 text-xs font-mono border transition-colors shrink-0 ${
                c.username === creator.username
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
              }`}
            >
              @{c.username}
            </button>
          ))}
        </div>
      </div>

      {/* Creator Profile Header */}
      <section className="p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-mono font-bold text-base sm:text-lg flex items-center justify-center shrink-0">
            {creator.monogram}
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 break-words">
                {creator.name}
              </h1>
              {creator.verified && (
                <BadgeCheck className="w-4 h-4 text-[#E05A3A] shrink-0" />
              )}
              <span className="font-mono text-xs text-zinc-500 break-all">
                belanja.cv/@{creator.username}
              </span>
              {creatorRatingStats && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                  <span>{creatorRatingStats.average}</span>
                  <span className="opacity-75">
                    ({creatorRatingStats.count} ulasan)
                  </span>
                </span>
              )}
            </div>

            {creator.role && (
              <div className="text-xs font-medium text-[#E05A3A]">
                {creator.role}
              </div>
            )}

            {creator.bio && (
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed break-words">
                {creator.bio}
              </p>
            )}

            {/* External Links */}
            {(creator.links || []).length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-2">
                {creator.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-400"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0">
          <button
            onClick={handleCopyProfile}
            className="w-full md:w-auto px-4 py-2.5 text-xs font-mono border border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 transition-colors flex items-center justify-center gap-2"
          >
            {copiedStore ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#3D7A5A] shrink-0" />
                <span>Tautan Profil Disalin</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>Salin belanja.cv/@{creator.username}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Filter Visibilitas Etalase Kreator */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setVisibilityFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
              visibilityFilter === 'all'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Semua Produk ({creatorProducts.length})
          </button>

          <button
            onClick={() => setVisibilityFilter('public')}
            className={`px-3 py-1.5 text-xs font-medium border transition-colors flex items-center gap-1.5 ${
              visibilityFilter === 'public'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>Publik di Beranda ({publicItems.length})</span>
          </button>

          <button
            onClick={() => setVisibilityFilter('private')}
            className={`px-3 py-1.5 text-xs font-medium border transition-colors flex items-center gap-1.5 ${
              visibilityFilter === 'private'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Khusus Link Private ({privateItems.length})</span>
          </button>
        </div>

        <span className="text-xs font-mono text-zinc-500">
          Item berlabel Private Link tidak ditampilkan di beranda utama
        </span>
      </div>

      {/* Product Grid */}
      {visibleProducts.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              creator={creator}
              ratingInfo={ratingMap[product.id]}
              viewMode="grid"
              showVisibilityBadge={true}
              onSelectCreator={onSelectCreator}
              onOpenPrivatePage={onOpenPrivatePage}
              onBuy={onBuy}
            />
          ))}
        </section>
      ) : (
        <div className="p-10 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] text-center space-y-2">
          <PackageOpen className="w-6 h-6 text-zinc-400 mx-auto" />
          <p className="text-xs font-mono text-zinc-500">
            Belum ada produk tayang pada filter etalase ini.
          </p>
        </div>
      )}
    </main>
  );
}