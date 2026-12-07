import { ArrowRight, ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PartCategory, PartItem } from '../types/catalog';
import { CATEGORY_LIST, getPredictiveSuggestions } from '../utils/catalogLogic';

interface HeroSectionProps {
  parts: PartItem[];
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectPart: (partId: number) => void;
  onExploreCatalog: () => void;
}

const CATEGORY_VISUALS: Record<
  PartCategory,
  { subtitle: string; imageUrl: string; specHint: string }
> = {
  'Exhaust System': {
    subtitle: 'Titanium & Valvetronic',
    imageUrl: '/src/assets/images/part_titanium_exhaust_1796619502467.jpg',
    specHint: 'Suara agresif & bobot ringan',
  },
  'Body & Paint': {
    subtitle: 'Dry Carbon & Widebody',
    imageUrl: '/src/assets/images/part_carbon_aero_1796619503059.jpg',
    specHint: 'Aerodinamika & stealth wrap',
  },
  Suspension: {
    subtitle: 'Coilover & Air Management',
    imageUrl: '/src/assets/images/part_coilover_suspension_1796619503178.jpg',
    specHint: 'Stance presisi & traksi sirkuit',
  },
  'Velg & Ban': {
    subtitle: 'Forged Monoblock & BBK',
    imageUrl: '/src/assets/images/part_forged_wheels_1796619503088.jpg',
    specHint: 'Massa rotasi ultra-ringan',
  },
  Lighting: {
    subtitle: 'Matrix LED & OLED',
    imageUrl: '/src/assets/images/part_matrix_lighting_1796619503443.jpg',
    specHint: 'Pencahayaan sekuensial tajam',
  },
};

export function HeroSection({
  parts,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onSelectCategory,
  onSelectPart,
  onExploreCatalog,
}: HeroSectionProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const blurTimerRef = useRef<number | null>(null);

  const suggestions = useMemo(
    () => getPredictiveSuggestions(parts, searchQuery, 6),
    [parts, searchQuery]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORY_LIST) {
      counts[cat] = parts.filter((p) => p.category === cat).length;
    }
    return counts;
  }, [parts]);

  const handleFocus = () => {
    if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    setSearchFocused(true);
  };

  const handleBlur = () => {
    blurTimerRef.current = window.setTimeout(() => {
      setSearchFocused(false);
    }, 160);
  };

  return (
    <section id="hero-section" className="border-b border-white/10 bg-[#0C0D10]">
      {/* Hero Banner Split / Full-Bleed Architectural Showcase */}
      <div className="mx-auto max-w-[1440px] px-6 pt-8 pb-12 lg:pt-10 lg:pb-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Hero Copy & Predictive Search */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-5 py-2">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wider text-orange-400">
                Atelier Modifikasi &amp; Suku Cadang Performa
              </p>
              <h1
                className="font-display text-4xl font-bold tracking-tight text-zinc-50 sm:text-5xl leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                Bangun Karakter Kendaraan Sesuai Standar Sirkuit.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-zinc-400">
                Jelajahi katalog komponen modifikasi mobil dan superbike berbahan titanium,
                forged aluminum, dan dry carbon. Uji tampilan 360 derajat serta hitung estimasi
                biaya bengkel secara langsung.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Jelajahi Katalog</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (parts[0]) onSelectPart(parts[0].id);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#14161B] px-5 py-3 text-sm font-medium text-zinc-200 transition-colors hover:border-orange-500/50 hover:text-zinc-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Coba Konfigurator 360°</span>
                </button>
              </div>
            </div>

            {/* Predictive Search Bar */}
            <div className="relative">
              <label htmlFor="predictive-search" className="mb-2 block text-xs font-medium text-zinc-400">
                Pencarian Instan Suku Cadang, Merek, atau Kendaraan
              </label>
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-400" />
                <input
                  id="predictive-search"
                  type="search"
                  value={searchQuery}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari misal: Titanium, Civic Type R, GT-R, Coilover..."
                  className="w-full rounded-lg border border-white/15 bg-[#14161B] py-3 pl-10 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Hapus kata kunci pencarian"
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 rounded p-1 text-zinc-400 hover:text-zinc-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Predictive Suggestions Dropdown */}
              {searchFocused && searchQuery.trim().length > 0 && (
                <div
                  role="listbox"
                  aria-label="Saran pencarian cepat"
                  className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-white/15 bg-[#14161B] shadow-2xl"
                >
                  {suggestions.length > 0 ? (
                    <ul className="divide-y divide-white/5">
                      {suggestions.map((item) => (
                        <li key={`${item.type}-${item.label}`}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              if (item.type === 'part' && item.partId) {
                                onSelectPart(item.partId);
                              } else {
                                onSearchChange(item.label);
                                onExploreCatalog();
                              }
                              setSearchFocused(false);
                            }}
                            className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/5 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-zinc-100">
                                {item.label}
                              </p>
                              <p className="truncate text-xs text-zinc-400">{item.sublabel}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-3 text-xs text-zinc-400">
                      Tidak ada saran langsung untuk &ldquo;{searchQuery}&rdquo;. Tekan lihat katalog
                      untuk hasil lengkap.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Hero Visual */}
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#14161B] lg:col-span-7 min-h-[280px] lg:min-h-[440px]">
            <img
              src="/src/assets/images/hero_custom_coupe_1796619502293.jpg"
              alt="Mobil sport widebody matte-black dengan velg forged bronze dan front splitter carbon di dalam bengkel Kurogarage"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-orange-400">Proyek Unggulan</p>
                <p className="font-display text-lg font-semibold text-zinc-50">
                  GT-R Matte Stealth Widebody Build
                </p>
              </div>
              <p className="font-mono text-xs text-zinc-300 tabular-nums">
                Forged 19&quot; · Dry Carbon Aero · Titanium Exhaust
              </p>
            </div>
          </div>
        </div>

        {/* Visual Category Shortcuts */}
        <div className="mt-10 border-t border-white/10 pt-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              Pintasan Kategori Modifikasi
            </h2>
            {selectedCategory !== 'Semua' && (
              <button
                type="button"
                onClick={() => onSelectCategory('Semua')}
                className="text-xs font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
              >
                Tampilkan Semua Kategori
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORY_LIST.map((category) => {
              const meta = CATEGORY_VISUALS[category];
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    onSelectCategory(isActive ? 'Semua' : category);
                    onExploreCatalog();
                  }}
                  aria-pressed={isActive}
                  className={`group relative overflow-hidden rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'border-orange-500 bg-[#1B1E25]'
                      : 'border-white/10 bg-[#14161B] hover:border-white/25 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                    <img
                      src={meta.imageUrl}
                      alt={category}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-zinc-100 truncate">
                        {category}
                      </span>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                        {categoryCounts[category] ?? 0}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400 truncate">{meta.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
