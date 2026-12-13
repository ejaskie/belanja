import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { CATEGORIES } from '../data/mockCatalog';
import ProductCard from '../components/ProductCard';

const FORMATS = ['Semua Format', 'FIGMA', 'PDF', 'ZIP', 'NOTION', 'REPO'];

export default function HomeExplore({
  products,
  creators,
  onSelectCreator,
  onOpenPrivatePage,
  onBuy,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedFormat, setSelectedFormat] = useState('Semua Format');
  const [sortBy, setSortBy] = useState('popular');
  const [viewMode, setViewMode] = useState('grid');
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const publicProducts = useMemo(
    () => products.filter((item) => item.visibility === 'public'),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const map = { Semua: publicProducts.length };
    CATEGORIES.slice(1).forEach((cat) => {
      map[cat] = publicProducts.filter((p) => p.category === cat).length;
    });
    return map;
  }, [publicProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = publicProducts.filter((item) => {
      const matchCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchFormat =
        selectedFormat === 'Semua Format' || item.format === selectedFormat;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.creatorUsername.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q);

      return matchCategory && matchFormat && matchSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'popular') return b.salesCount - a.salesCount;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return 0;
    });
  }, [publicProducts, searchQuery, selectedCategory, selectedFormat, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setSelectedFormat('Semua Format');
    setSortBy('popular');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk digital, template, atau kreator..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="min-w-0 flex-1 sm:flex-initial px-2.5 sm:px-3 py-2 text-xs bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 truncate"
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
              className="min-w-0 flex-1 sm:flex-initial px-2.5 sm:px-3 py-2 text-xs bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 truncate"
            >
              <option value="popular">Terpopuler</option>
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
                    : 'text-zinc-500'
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
                    : 'text-zinc-500'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] text-zinc-600 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-[10px] ${
                    active
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {categoryCounts[category] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
          <div className="flex items-center gap-2 font-mono">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              Menampilkan{' '}
              <strong className="text-zinc-900 dark:text-zinc-100">
                {filteredProducts.length}
              </strong>{' '}
              produk publik
            </span>
          </div>

          {(searchQuery ||
            selectedCategory !== 'Semua' ||
            selectedFormat !== 'Semua Format') && (
            <button
              onClick={resetFilters}
              className="text-xs font-mono text-[#E05A3A] hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>
      </section>

      {filteredProducts.length > 0 ? (
        <section
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {filteredProducts.map((product) => {
            const creator = creators.find(
              (c) => c.username === product.creatorUsername
            );
            return (
              <ProductCard
                key={product.id}
                product={product}
                creator={creator}
                viewMode={viewMode}
                onSelectCreator={onSelectCreator}
                onOpenPrivatePage={onOpenPrivatePage}
                onBuy={onBuy}
              />
            );
          })}
        </section>
      ) : (
        <div className="py-16 text-center border border-dashed border-zinc-300 dark:border-zinc-800 space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Tidak ada produk publik yang cocok dengan kata kunci atau filter saat ini.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Tampilkan Semua Produk
          </button>
        </div>
      )}

      <section className="pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Etalase Kreator Aktif (Termasuk Produk Private Link)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {creators.map((creator) => {
            const creatorItems = products.filter(
              (p) => p.creatorUsername === creator.username
            );
            const privateCount = creatorItems.filter(
              (p) => p.visibility === 'private'
            ).length;

            return (
              <button
                key={creator.username}
                onClick={() => onSelectCreator(creator.username)}
                className="p-3.5 text-left border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] hover:border-zinc-900 dark:hover:border-zinc-500 transition-colors flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-mono text-xs text-[#E05A3A]">
                    @{creator.username}
                  </div>
                  <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                    {creator.name}
                  </div>
                  <div className="text-[11px] text-zinc-500 font-mono">
                    {creatorItems.length} produk ({privateCount} private link)
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}