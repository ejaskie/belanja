import { useState } from 'react';
import {
  ArrowLeft,
  Lock,
  Globe,
  CheckCircle2,
  Link2,
  Check,
  ShoppingBag,
} from 'lucide-react';
import ProductCover from '../components/ProductCover';
import { formatRupiah } from '../data/mockCatalog';

export default function PrivateLinkPage({
  product,
  creator,
  isLoading,
  onSelectCreator,
  onBackHome,
  onBuy,
}) {
  const [copied, setCopied] = useState(false);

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

  const handleCopy = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/s/${product.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => onSelectCreator(product.creatorUsername)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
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
              <Lock className="w-3 h-3" /> Unlisted / Private Link
            </>
          ) : (
            <>
              <Globe className="w-3 h-3" /> Katalog Publik
            </>
          )}
        </span>
      </div>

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
              <span>Slug Tautan</span>
              <span className="text-zinc-900 dark:text-zinc-100 truncate">
                /s/{product.slug}
              </span>
            </div>
            {product.fileName && (
              <div className="flex justify-between gap-2">
                <span>Nama File</span>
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
          </div>
        </div>

        <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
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

            <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
              {product.title}
            </h1>

            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {product.summary}
            </p>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-mono uppercase text-zinc-500">
                Rincian File & Akses
              </div>
              <ul className="space-y-2">
                {product.deliverables.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#3D7A5A] shrink-0 mt-0.5" />
                    <span>{item}</span>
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

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-3.5 py-2.5 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-300 flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>

              <button
                onClick={() => onBuy(product)}
                className="px-5 py-2.5 text-xs font-semibold bg-[#E05A3A] hover:bg-[#c94b2d] text-white transition-colors flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Beli Instan via QRIS</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}