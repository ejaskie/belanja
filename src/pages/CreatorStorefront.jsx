import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  ExternalLink,
  Link2,
  Check,
  Globe,
  Lock,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';

export default function CreatorStorefront({
  creator,
  creators,
  products,
  onSelectCreator,
  onOpenPrivatePage,
  onBackHome,
  onBuy,
}) {
  const [visibilityFilter, setVisibilityFilter] = useState('all'); // 'all' | 'public' | 'private'
  const [copiedStore, setCopiedStore] = useState(false);

  if (!creator) return null;

  const creatorProducts = products.filter(
    (p) => p.creatorUsername === creator.username
  );
  const publicItems = creatorProducts.filter((p) => p.visibility === 'public');
  const privateItems = creatorProducts.filter((p) => p.visibility === 'private');

  const visibleProducts = creatorProducts.filter((p) => {
    if (visibilityFilter === 'public') return p.visibility === 'public';
    if (visibilityFilter === 'private') return p.visibility === 'private';
    return true;
  });

  const handleCopyProfile = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/@${creator.username}`);
    setCopiedStore(true);
    setTimeout(() => setCopiedStore(false), 1800);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda Publik</span>
        </button>

        {/* Quick Switch Between Creators */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {creators.map((c) => (
            <button
              key={c.username}
              onClick={() => {
                setVisibilityFilter('all');
                onSelectCreator(c.username);
              }}
              className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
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
      <section className="p-5 sm:p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-mono font-bold text-lg flex items-center justify-center shrink-0">
            {creator.monogram}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {creator.name}
              </h1>
              {creator.verified && (
                <BadgeCheck className="w-4 h-4 text-[#E05A3A]" />
              )}
              <span className="font-mono text-xs text-zinc-500">
                belanja.cv/@{creator.username}
              </span>
            </div>

            <div className="text-xs font-medium text-[#E05A3A]">
              {creator.role}
            </div>

            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              {creator.bio}
            </p>

            {/* External Links */}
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
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <button
            onClick={handleCopyProfile}
            className="w-full md:w-auto px-4 py-2.5 text-xs font-mono border border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 transition-colors flex items-center justify-center gap-2"
          >
            {copiedStore ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
                <span>Tautan Profil Disalin</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span>Salin belanja.cv/@{creator.username}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Filter Visibilitas Etalase Kreator */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-1.5">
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
            <Globe className="w-3.5 h-3.5" />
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
            <Lock className="w-3.5 h-3.5" />
            <span>Khusus Link Private ({privateItems.length})</span>
          </button>
        </div>

        <span className="text-xs font-mono text-zinc-500">
          Item berlabel Private Link tidak ditampilkan di beranda utama
        </span>
      </div>

      {/* Product Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            creator={creator}
            viewMode="grid"
            showVisibilityBadge={true}
            onSelectCreator={onSelectCreator}
            onOpenPrivatePage={onOpenPrivatePage}
            onBuy={onBuy}
          />
        ))}
      </section>
    </main>
  );
}