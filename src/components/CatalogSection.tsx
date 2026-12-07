import { Check, Heart, RotateCcw, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FilterState, PartItem, SortOption } from '../types/catalog';
import {
  CATEGORY_LIST,
  MAX_CATALOG_PRICE,
  extractUniqueFinishes,
  extractUniqueVehicles,
  formatRupiah,
} from '../utils/catalogLogic';

interface CatalogSectionProps {
  allParts: PartItem[];
  filteredParts: PartItem[];
  filters: FilterState;
  compareIds: number[];
  wishlistIds: number[];
  loading: boolean;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onSelectPart: (partId: number) => void;
  onToggleCompare: (partId: number) => void;
  onToggleWishlist: (partId: number) => void;
  onOpenCompareView: () => void;
}

export function CatalogSection({
  allParts,
  filteredParts,
  filters,
  compareIds,
  wishlistIds,
  loading,
  onUpdateFilters,
  onResetFilters,
  onSelectPart,
  onToggleCompare,
  onToggleWishlist,
  onOpenCompareView,
}: CatalogSectionProps) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const vehicleModels = useMemo(() => extractUniqueVehicles(allParts), [allParts]);
  const finishes = useMemo(() => extractUniqueFinishes(allParts), [allParts]);

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <h3 className="font-display text-sm font-semibold text-zinc-100">Filter Spesifikasi</h3>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-orange-400 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <label htmlFor="filter-category" className="block text-xs font-medium text-zinc-400">
          Kategori Part
        </label>
        <select
          id="filter-category"
          value={filters.category}
          onChange={(e) => onUpdateFilters({ category: e.target.value })}
          className="w-full rounded-lg border border-white/10 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
        >
          <option value="Semua">Semua Kategori</option>
          {CATEGORY_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Vehicle Compatibility Filter */}
      <div className="space-y-2">
        <label htmlFor="filter-vehicle" className="block text-xs font-medium text-zinc-400">
          Kompatibilitas Model Kendaraan
        </label>
        <select
          id="filter-vehicle"
          value={filters.vehicleModel}
          onChange={(e) => onUpdateFilters({ vehicleModel: e.target.value })}
          className="w-full rounded-lg border border-white/10 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
        >
          <option value="Semua">Semua Model Kendaraan</option>
          {vehicleModels.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range Slider */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="filter-max-price" className="text-xs font-medium text-zinc-400">
            Batas Harga Maksimal
          </label>
          <span className="font-mono text-xs font-medium text-orange-400 tabular-nums">
            {formatRupiah(filters.maxPrice)}
          </span>
        </div>
        <input
          id="filter-max-price"
          type="range"
          min={10000000}
          max={MAX_CATALOG_PRICE}
          step={1000000}
          value={filters.maxPrice}
          onChange={(e) => onUpdateFilters({ maxPrice: Number(e.target.value) })}
          className="kuro-range w-full"
        />
        <div className="flex justify-between font-mono text-[11px] text-zinc-500 tabular-nums">
          <span>Rp 10 Jt</span>
          <span>Rp 60 Jt</span>
        </div>
      </div>

      {/* Finishing Filter */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-zinc-400">Pilihan Warna / Finishing</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onUpdateFilters({ finish: 'Semua' })}
            className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer truncate ${
              filters.finish === 'Semua'
                ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                : 'border-white/10 bg-[#1B1E25] text-zinc-300 hover:border-white/25'
            }`}
          >
            Semua
          </button>
          {finishes.map((fin) => (
            <button
              key={fin}
              type="button"
              onClick={() => onUpdateFilters({ finish: filters.finish === fin ? 'Semua' : fin })}
              className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer truncate ${
                filters.finish === fin
                  ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                  : 'border-white/10 bg-[#1B1E25] text-zinc-300 hover:border-white/25'
              }`}
            >
              {fin}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Availability Filter */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-zinc-400">Status Ketersediaan</span>
        <div className="flex flex-col gap-1.5">
          {(['Semua', 'Ready Stock', 'Pre-Order'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => onUpdateFilters({ stockStatus: status })}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                filters.stockStatus === status
                  ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                  : 'border-white/10 bg-[#1B1E25] text-zinc-300 hover:border-white/25'
              }`}
            >
              <span>{status === 'Semua' ? 'Semua Status' : status}</span>
              {filters.stockStatus === status && <Check className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <section id="katalog-section" className="mx-auto max-w-[1440px] px-6 py-12">
      {/* Header & Sort Bar */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
            Katalog Part &amp; Paket Modifikasi
          </h2>
          <p className="mt-1 text-sm text-zinc-400 tabular-nums">
            Menampilkan {filteredParts.length} dari {allParts.length} komponen modifikasi tersedia
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((prev) => !prev)}
            className="inline-flex lg:hidden items-center gap-2 rounded-lg border border-white/15 bg-[#14161B] px-3.5 py-2 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filter</span>
          </button>

          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={onOpenCompareView}
              className="inline-flex items-center gap-2 rounded-lg border border-orange-500/60 bg-orange-500/15 px-3.5 py-2 text-xs font-semibold text-orange-300 hover:bg-orange-500/25 cursor-pointer tabular-nums whitespace-nowrap shrink-0"
            >
              <span>Bandingkan {compareIds.length} Produk</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-zinc-400 whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="sort-select"
              value={filters.sortBy}
              onChange={(e) => onUpdateFilters({ sortBy: e.target.value as SortOption })}
              className="rounded-lg border border-white/15 bg-[#14161B] px-3 py-2 text-xs font-medium text-zinc-100 focus:border-orange-500 focus:outline-none"
            >
              <option value="most_popular">Paling Populer</option>
              <option value="lowest_price">Harga Terendah</option>
              <option value="highest_price">Harga Tertinggi</option>
              <option value="newest">Terbaru</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="mb-6 rounded-xl border border-white/10 bg-[#14161B] p-5 lg:hidden">
          {filterSidebarContent}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sticky Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-xl border border-white/10 bg-[#14161B] p-5">
            {filterSidebarContent}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[380px] animate-pulse rounded-xl border border-white/10 bg-[#14161B]"
                />
              ))}
            </div>
          ) : filteredParts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#14161B] px-6 py-16 text-center">
              <p className="font-display text-lg font-semibold text-zinc-100">
                Tidak ada part yang cocok dengan kriteria filter Anda
              </p>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                Coba longgarkan batas harga maksimal, ubah pilihan finishing, atau reset pencarian
                untuk melihat seluruh katalog kami.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-6 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div
              data-testid="catalog-grid"
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
            >
              {filteredParts.map((part) => {
                const isCompared = compareIds.includes(part.id);
                const isWishlisted = wishlistIds.includes(part.id);
                return (
                  <article
                    key={part.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#14161B] transition-all duration-150 hover:-translate-y-0.5 hover:border-white/25"
                  >
                    <div>
                      {/* Image Slot */}
                      <button
                        type="button"
                        onClick={() => onSelectPart(part.id)}
                        className="relative block aspect-[4/3] w-full overflow-hidden bg-zinc-900 cursor-pointer"
                      >
                        <img
                          src={part.imageUrl}
                          alt={part.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14161B]/60 via-transparent to-transparent" />
                      </button>

                      {/* Card Body */}
                      <div className="p-5">
                        {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                          <span className="truncate">
                            {part.brand} · {part.category}
                          </span>
                          <span
                            className={`shrink-0 font-medium ${
                              part.stockStatus === 'Ready Stock'
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {part.stockStatus}
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-base font-semibold text-zinc-100 line-clamp-2 min-h-[2.75rem]">
                          <button
                            type="button"
                            onClick={() => onSelectPart(part.id)}
                            className="text-left hover:text-orange-400 transition-colors cursor-pointer"
                          >
                            {part.name}
                          </button>
                        </h3>

                        <p className="mt-1.5 text-xs text-zinc-400 truncate">
                          Cocok: {part.compatibility.join(', ')}
                        </p>

                        <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-white/5 pt-3">
                          <span className="font-mono text-base font-semibold text-zinc-50 tabular-nums">
                            {formatRupiah(part.price)}
                          </span>
                          <span className="text-xs text-zinc-400 shrink-0">
                            {part.installDifficulty}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#111318] px-5 py-3">
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => onToggleCompare(part.id)}
                          aria-label={`Bandingkan ${part.name}`}
                          className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-orange-500 cursor-pointer"
                        />
                        <span>Bandingkan</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(part.id)}
                          aria-label={
                            isWishlisted
                              ? `Hapus ${part.name} dari wishlist`
                              : `Simpan ${part.name} ke wishlist`
                          }
                          aria-pressed={isWishlisted}
                          className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                            isWishlisted
                              ? 'border-orange-500/60 bg-orange-500/15 text-orange-400'
                              : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-100'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-orange-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectPart(part.id)}
                          className="rounded-lg bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:bg-orange-500 hover:text-zinc-950 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Detail &amp; 360°
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
