import { useState, useMemo } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Link2,
  Check,
  ArrowUpRight,
  ShoppingBag,
  PackageOpen,
  FileText,
  Star,
} from 'lucide-react';
import { CATEGORIES, formatRupiah } from '../data/mockCatalog';

function getCreatorInitials(creator, username) {
  const source = (creator?.name || username || 'CV').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function HomeExplore({
  products = [],
  creators = [],
  ratingMap = {},
  onSelectCreator,
  onOpenPrivatePage,
  onBuy,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(
    CATEGORIES[0] || 'Semua'
  );
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'top_rated' | 'newest' | 'price_low' | 'price_high'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [copiedId, setCopiedId] = useState(null);

  // Hanya tampilkan produk publik yang sudah disetujui kurasi Admin (approved)
  const publicProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.visibility === 'public' &&
          (p.moderationStatus || 'approved') === 'approved'
      ),
    [products]
  );

  // Peta profil kreator berdasarkan username
  const creatorMap = useMemo(() => {
    const map = {};
    for (const c of creators) {
      map[c.username] = c;
    }
    return map;
  }, [creators]);

  // Daftar format file unik yang tersedia dari produk publik
  const availableFormats = useMemo(() => {
    const set = new Set();
    for (const p of publicProducts) {
      if (p.format) set.add(String(p.format).toUpperCase());
    }
    return Array.from(set).sort();
  }, [publicProducts]);

  // Hitung jumlah produk per kategori
  const categoryCounts = useMemo(() => {
    const counts = { [CATEGORIES[0] || 'Semua']: publicProducts.length };
    for (const cat of CATEGORIES.slice(1)) {
      counts[cat] = publicProducts.filter((p) => p.category === cat).length;
    }
    return counts;
  }, [publicProducts]);

  // Filter & urutkan produk publik
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = publicProducts.filter((item) => {
      if (
        selectedCategory !== (CATEGORIES[0] || 'Semua') &&
        item.category !== selectedCategory
      ) {
        return false;
      }

      if (
        formatFilter !== 'ALL' &&
        String(item.format || '').toUpperCase() !== formatFilter
      ) {
        return false;
      }

      if (!q) return true;

      const creatorName = (
        creatorMap[item.creatorUsername]?.name || ''
      ).toLowerCase();

      return (
        item.title.toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        item.creatorUsername.toLowerCase().includes(q) ||
        creatorName.includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.format || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'top_rated') {
        const rA = ratingMap[a.id]?.average || 0;
        const rB = ratingMap[b.id]?.average || 0;
        if (rB !== rA) return rB - rA;
        return (ratingMap[b.id]?.count || 0) - (ratingMap[a.id]?.count || 0);
      }
      if (sortBy === 'newest') {
        return String(b.createdAt || '').localeCompare(
          String(a.createdAt || '')
        );
      }
      if (sortBy === 'price_low') {
        return Number(a.price || 0) - Number(b.price || 0);
      }
      if (sortBy === 'price_high') {
        return Number(b.price || 0) - Number(a.price || 0);
      }
      return Number(b.salesCount || 0) - Number(a.salesCount || 0);
    });
  }, [
    publicProducts,
    selectedCategory,
    formatFilter,
    search,
    sortBy,
    creatorMap,
    ratingMap,
  ]);

  const handleCopyProductLink = async (product) => {
    const shareUrl = `${window.location.origin}/s/${encodeURIComponent(
      product.slug
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(product.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === product.id ? null : prev));
      }, 2000);
    } catch {
      onOpenPrivatePage(product.slug);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5 overflow-x-hidden">
      {/* Bar Pencarian & Filter */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk digital, template, atau kreator..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E05A3A]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              aria-label="Filter format file"
              className="min-w-0 flex-1 sm:flex-initial px-2.5 sm:px-3 py-2 text-xs bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 truncate focus:outline-none focus:border-[#E05A3A]"
            >
              <option value="ALL">Semua Format</option>
              {availableFormats.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan produk"
              className="min-w-0 flex-1 sm:flex-initial px-2.5 sm:px-3 py-2 text-xs bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 truncate focus:outline-none focus:border-[#E05A3A]"
            >
              <option value="popular">Terpopuler</option>
              <option value="top_rated">Rating Tertinggi</option>
              <option value="newest">Terbaru</option>
              <option value="price_low">Termurah</option>
              <option value="price_high">Termahal</option>
            </select>

            <div className="flex items-center border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#141417] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan Grid"
                className={`p-2 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Tampilan List"
                className={`p-2 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bar Kategori */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            const count = categoryCounts[cat] ?? 0;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium border transition-colors shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#141417] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono text-[11px] opacity-70">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Info Jumlah Hasil */}
        <div className="flex items-center justify-between text-xs font-mono text-zinc-500 pt-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>
              Menampilkan{' '}
              <strong className="text-zinc-900 dark:text-zinc-100">
                {filteredProducts.length}
              </strong>{' '}
              produk publik
            </span>
          </div>

          {(search ||
            formatFilter !== 'ALL' ||
            selectedCategory !== (CATEGORIES[0] || 'Semua')) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFormatFilter('ALL');
                setSelectedCategory(CATEGORIES[0] || 'Semua');
              }}
              className="text-[#E05A3A] hover:underline shrink-0"
            >
              Reset Filter
            </button>
          )}
        </div>
      </section>

      {/* Daftar Produk */}
      {filteredProducts.length === 0 ? (
        <section className="p-10 sm:p-14 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] text-center space-y-3">
          <PackageOpen className="w-8 h-8 text-zinc-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Belum ada produk yang sesuai
            </h2>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              Coba ubah kata kunci pencarian, pilih kategori lain, atau terbitkan produk publik pertama melalui Creator Studio.
            </p>
          </div>
        </section>
      ) : viewMode === 'grid' ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredProducts.map((product) => {
            const creator = creatorMap[product.creatorUsername];
            const initials = getCreatorInitials(
              creator,
              product.creatorUsername
            );
            const isCopied = copiedId === product.id;
            const ratingInfo = ratingMap[product.id];

            return (
              <article
                key={product.id}
                className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col justify-between overflow-hidden hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
              >
                <div>
                  {/* Cover Thumbnail */}
                  <div
                    onClick={() => onOpenPrivatePage(product.slug)}
                    className="relative aspect-[16/9] bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 overflow-hidden cursor-pointer group"
                  >
                    {product.coverUrl ? (
                      <img
                        src={product.coverUrl}
                        alt={product.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-zinc-400 bg-zinc-100 dark:bg-[#18181C]">
                        <FileText className="w-7 h-7 stroke-[1.5]" />
                        <span className="text-[11px] font-mono uppercase">
                          {product.format} DIGITAL ASSET
                        </span>
                      </div>
                    )}

                    {/* Badge Kategori */}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[11px] font-medium bg-black/80 text-zinc-100 border border-zinc-700/80">
                      {product.category}
                    </span>

                    {/* Badge Rating Bintang (Jika Sudah Ada Ulasan) */}
                    {ratingInfo?.count > 0 && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[11px] font-mono font-semibold bg-black/85 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{ratingInfo.average}</span>
                        <span className="text-zinc-400">
                          ({ratingInfo.count})
                        </span>
                      </span>
                    )}

                    {/* Badge Format */}
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 text-[11px] font-mono font-semibold bg-black/85 text-zinc-200 border border-zinc-700">
                      {product.format}
                    </span>
                  </div>

                  {/* Info Penjual & Produk */}
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectCreator(product.creatorUsername)
                        }
                        className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] min-w-0"
                      >
                        <span className="w-5 h-5 bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                          {initials}
                        </span>
                        <span className="truncate">
                          @{product.creatorUsername}
                        </span>
                      </button>

                      <span className="text-[11px] text-zinc-500 shrink-0">
                        {product.fileSize}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2
                        onClick={() => onOpenPrivatePage(product.slug)}
                        className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 hover:text-[#E05A3A] cursor-pointer line-clamp-1"
                      >
                        {product.title}
                      </h2>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {product.summary}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Harga & Tombol Aksi */}
                <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800/90 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 tabular-nums">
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

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyProductLink(product)}
                      title="Salin tautan produk"
                      aria-label="Salin tautan produk"
                      className="p-2 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenPrivatePage(product.slug)}
                      title="Buka halaman detail produk"
                      aria-label="Buka halaman detail produk"
                      className="p-2 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onBuy(product)}
                      className="px-3.5 py-2 bg-zinc-900 hover:bg-[#E05A3A] text-white dark:bg-zinc-100 dark:hover:bg-[#E05A3A] dark:text-zinc-900 dark:hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Beli</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        /* Tampilan List */
        <section className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
          {filteredProducts.map((product) => {
            const isCopied = copiedId === product.id;
            const ratingInfo = ratingMap[product.id];

            return (
              <article
                key={product.id}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  {product.coverUrl ? (
                    <img
                      src={product.coverUrl}
                      alt={product.title}
                      loading="lazy"
                      onClick={() => onOpenPrivatePage(product.slug)}
                      className="w-20 h-14 object-cover border border-zinc-200 dark:border-zinc-800 shrink-0 cursor-pointer"
                    />
                  ) : (
                    <div
                      onClick={() => onOpenPrivatePage(product.slug)}
                      className="w-20 h-14 border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <FileText className="w-5 h-5 text-zinc-400" />
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-zinc-500">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectCreator(product.creatorUsername)
                        }
                        className="text-[#E05A3A] hover:underline"
                      >
                        @{product.creatorUsername}
                      </button>
                      <span>•</span>
                      <span>{product.category}</span>
                      <span>•</span>
                      <span>
                        {product.format} ({product.fileSize})
                      </span>
                      {ratingInfo?.count > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            ★ {ratingInfo.average} ({ratingInfo.count})
                          </span>
                        </>
                      )}
                    </div>

                    <h2
                      onClick={() => onOpenPrivatePage(product.slug)}
                      className="font-bold text-sm text-zinc-900 dark:text-zinc-100 hover:text-[#E05A3A] cursor-pointer truncate"
                    >
                      {product.title}
                    </h2>

                    <p className="text-xs text-zinc-500 line-clamp-1">
                      {product.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800/80 shrink-0">
                  <div className="sm:text-right font-mono">
                    <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {formatRupiah(product.price)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {product.salesCount} terjual
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyProductLink(product)}
                      title="Salin tautan produk"
                      className="p-2 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#3D7A5A]" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenPrivatePage(product.slug)}
                      title="Detail produk"
                      className="p-2 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onBuy(product)}
                      className="px-3.5 py-2 bg-zinc-900 hover:bg-[#E05A3A] text-white dark:bg-zinc-100 dark:hover:bg-[#E05A3A] dark:text-zinc-900 dark:hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Beli</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}