import { useState } from 'react';
import {
  ArrowUpRight,
  Lock,
  Globe,
  Link2,
  Check,
  ShoppingBag,
  Star,
} from 'lucide-react';
import ProductCover from './ProductCover';
import { formatRupiah } from '../data/mockCatalog';

export default function ProductCard({
  product,
  creator,
  ratingInfo = null,
  viewMode = 'grid',
  showVisibilityBadge = false,
  onSelectCreator,
  onOpenPrivatePage,
  onBuy,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = (e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/s/${product.slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleOpenDetail = () => {
    if (onOpenPrivatePage) {
      onOpenPrivatePage(product.slug);
    } else {
      onBuy(product);
    }
  };

  if (viewMode === 'list') {
    return (
      <article className="group border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] hover:border-zinc-900 dark:hover:border-zinc-500 transition-colors p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div
            onClick={handleOpenDetail}
            className="w-28 h-16 shrink-0 border border-zinc-200 dark:border-zinc-800 cursor-pointer"
          >
            <ProductCover
              coverUrl={product.coverUrl}
              title={product.title}
              format={product.format}
              accent={product.accent}
            />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => onSelectCreator(product.creatorUsername)}
                className="font-mono text-zinc-600 dark:text-zinc-400 hover:text-[#E05A3A] dark:hover:text-[#E05A3A] transition-colors"
              >
                @{product.creatorUsername}
              </button>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {product.category}
              </span>
              {ratingInfo?.count > 0 && (
                <>
                  <span className="text-zinc-300 dark:text-zinc-700">•</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">
                    ★ {ratingInfo.average} ({ratingInfo.count})
                  </span>
                </>
              )}
              {showVisibilityBadge && (
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono border ${
                    product.visibility === 'public'
                      ? 'border-[#3D7A5A]/40 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]'
                      : 'border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {product.visibility === 'public' ? (
                    <>
                      <Globe className="w-2.5 h-2.5" /> Publik
                    </>
                  ) : (
                    <>
                      <Lock className="w-2.5 h-2.5" /> Private Link
                    </>
                  )}
                </span>
              )}
            </div>

            <h3
              onClick={handleOpenDetail}
              className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base leading-snug cursor-pointer group-hover:text-[#E05A3A] transition-colors truncate"
            >
              {product.title}
            </h3>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-1">
              {product.summary}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800/80 shrink-0">
          <div className="text-left sm:text-right">
            <div className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formatRupiah(product.price)}
            </div>
            <div className="text-[11px] font-mono text-zinc-500">
              {product.salesCount} terjual
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopyLink}
              title="Salin tautan produk (/s/:slug)"
              className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
            </button>

            {onOpenPrivatePage && (
              <button
                onClick={() => onOpenPrivatePage(product.slug)}
                title="Buka halaman tautan produk"
                className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => onBuy(product)}
              className="px-3.5 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:bg-[#E05A3A] dark:hover:bg-[#E05A3A] dark:hover:text-white transition-colors flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Beli</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] hover:border-zinc-900 dark:hover:border-zinc-500 transition-colors flex flex-col justify-between">
      <div>
        {/* Cover Image */}
        <div
          onClick={handleOpenDetail}
          className="relative h-44 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer"
        >
          <ProductCover
            coverUrl={product.coverUrl}
            title={product.title}
            format={product.format}
            accent={product.accent}
          />

          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 text-[10px] font-mono bg-[#0D0D0F]/90 text-zinc-200 border border-zinc-700">
              {product.category}
            </span>

            {showVisibilityBadge ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border ${
                  product.visibility === 'public'
                    ? 'bg-[#141B18]/95 border-[#3D7A5A] text-[#7BD4A6]'
                    : 'bg-[#1F1A12]/95 border-amber-500/70 text-amber-300'
                }`}
              >
                {product.visibility === 'public' ? (
                  <>
                    <Globe className="w-2.5 h-2.5" /> Publik
                  </>
                ) : (
                  <>
                    <Lock className="w-2.5 h-2.5" /> Private Link
                  </>
                )}
              </span>
            ) : (
              ratingInfo?.count > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#0D0D0F]/90 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                  <span>{ratingInfo.average}</span>
                  <span className="text-zinc-400">({ratingInfo.count})</span>
                </span>
              )
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <button
              onClick={() => onSelectCreator(product.creatorUsername)}
              className="font-mono text-zinc-600 dark:text-zinc-400 hover:text-[#E05A3A] dark:hover:text-[#E05A3A] transition-colors flex items-center gap-1.5"
            >
              <span className="w-4 h-4 bg-zinc-200 dark:bg-zinc-800 text-[9px] font-semibold flex items-center justify-center text-zinc-800 dark:text-zinc-200">
                {creator?.monogram ||
                  product.creatorUsername.slice(0, 2).toUpperCase()}
              </span>
              <span>@{product.creatorUsername}</span>
            </button>
            <span className="font-mono text-[11px] text-zinc-500">
              {product.fileSize}
            </span>
          </div>

          <h3
            onClick={handleOpenDetail}
            className="font-semibold text-zinc-900 dark:text-zinc-100 text-[15px] leading-snug line-clamp-2 cursor-pointer group-hover:text-[#E05A3A] transition-colors"
          >
            {product.title}
          </h3>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
            {product.summary}
          </p>
        </div>
      </div>

      {/* Footer Price & Action */}
      <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800/90 flex items-center justify-between gap-2">
        <div>
          <div className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 tabular-nums">
            {formatRupiah(product.price)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500 flex items-center gap-1.5">
            <span>{product.salesCount} terjual</span>
            {ratingInfo?.count > 0 && (
              <>
                <span>•</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  ★ {ratingInfo.average}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopyLink}
            title="Salin direct link /s/:slug"
            className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
          </button>

          {onOpenPrivatePage && (
            <button
              onClick={() => onOpenPrivatePage(product.slug)}
              title="Buka halaman link produk"
              className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => onBuy(product)}
            className="px-3 py-1.5 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:bg-[#E05A3A] dark:hover:bg-[#E05A3A] dark:hover:text-white transition-colors flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Beli</span>
          </button>
        </div>
      </div>
    </article>
  );
}