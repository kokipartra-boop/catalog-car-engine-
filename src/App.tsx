import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CatalogSection } from './components/CatalogSection';
import { ComparisonView } from './components/ComparisonView';
import { HeroSection } from './components/HeroSection';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { ProductDetailView } from './components/ProductDetailView';
import { WishlistDrawer } from './components/WishlistDrawer';
import type {
  AnalyticsSummary,
  FilterState,
  PartItem,
  PartPayload,
  QuoteRequest,
  StockStatus,
} from './types/catalog';
import {
  apiBulkUpdateParts,
  apiCreatePart,
  apiDeletePart,
  apiFetchCatalog,
  apiIncrementView,
  apiSubmitQuote,
  apiToggleWishlist,
  apiUpdatePart,
} from './utils/apiClient';
import {
  MAX_CATALOG_PRICE,
  filterAndSortParts,
  toggleCompareSelection,
} from './utils/catalogLogic';

const INITIAL_FILTERS: FilterState = {
  search: '',
  category: 'Semua',
  vehicleModel: 'Semua',
  finish: 'Semua',
  stockStatus: 'Semua',
  maxPrice: MAX_CATALOG_PRICE,
  sortBy: 'most_popular',
};

const WISHLIST_STORAGE_KEY = 'kurogarage_wishlist_ids';

export default function App() {
  const [parts, setParts] = useState<PartItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareToast, setCompareToast] = useState<string | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState<boolean>(false);
  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    try {
      const saved = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const loadData = useCallback(async () => {
    try {
      const data = await apiFetchCatalog();
      setParts(data.parts);
      setAnalytics(data.analytics);
      setQuotes(data.quotes);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  const filteredParts = useMemo(() => filterAndSortParts(parts, filters), [parts, filters]);

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? null,
    [parts, selectedPartId]
  );

  const comparedParts = useMemo(
    () =>
      compareIds
        .map((id) => parts.find((p) => p.id === id))
        .filter((p): p is PartItem => Boolean(p)),
    [compareIds, parts]
  );

  const wishlistItems = useMemo(
    () =>
      wishlistIds
        .map((id) => parts.find((p) => p.id === id))
        .filter((p): p is PartItem => Boolean(p)),
    [wishlistIds, parts]
  );

  const handleNavigate = (route: ActiveRoute, sectionId?: string) => {
    setActiveRoute(route);
    if (route === 'admin') {
      loadData();
    }
    window.setTimeout(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo(0, 0);
    }, 20);
  };

  const handleSelectPart = async (partId: number) => {
    setSelectedPartId(partId);
    setActiveRoute('detail');
    window.scrollTo(0, 0);

    try {
      const updated = await apiIncrementView(partId);
      if (updated) {
        setParts((prev) => prev.map((p) => (p.id === partId ? updated : p)));
      }
    } catch {
      // Non-blocking analytics call
    }
  };

  const handleToggleCompare = (partId: number) => {
    const result = toggleCompareSelection(compareIds, partId, 3);
    setCompareIds(result.nextIds);
    if (result.limitReached) {
      setCompareToast('Maksimal 3 produk dapat dibandingkan secara bersamaan.');
      window.setTimeout(() => setCompareToast(null), 3000);
    }
  };

  const handleToggleWishlist = async (partId: number) => {
    const exists = wishlistIds.includes(partId);
    const action = exists ? 'remove' : 'add';
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== partId) : [...prev, partId]
    );

    try {
      const updated = await apiToggleWishlist(partId, action);
      if (updated) {
        setParts((prev) => prev.map((p) => (p.id === partId ? updated : p)));
      }
    } catch {
      // Keep optimistic wishlist state
    }
  };

  const handleCreatePart = async (payload: PartPayload) => {
    await apiCreatePart(payload);
    await loadData();
  };

  const handleUpdatePart = async (id: number, payload: Partial<PartPayload>) => {
    await apiUpdatePart(id, payload);
    await loadData();
  };

  const handleDeletePart = async (id: number) => {
    await apiDeletePart(id);
    setCompareIds((prev) => prev.filter((item) => item !== id));
    setWishlistIds((prev) => prev.filter((item) => item !== id));
    await loadData();
  };

  const handleBulkUpdate = async (input: {
    ids: number[];
    priceMode: 'unchanged' | 'set_fixed' | 'percent_adjust';
    priceValue: number;
    stockStatus: StockStatus | 'unchanged';
  }) => {
    await apiBulkUpdateParts(input);
    await loadData();
  };

  const handleSubmitQuote = async (quote: QuoteRequest): Promise<QuoteRequest> => {
    const created = await apiSubmitQuote(quote);
    await loadData();
    return created;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-zinc-100">
      <Navbar
        activeRoute={activeRoute}
        compareCount={compareIds.length}
        wishlistCount={wishlistItems.length}
        onNavigate={handleNavigate}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      {errorMsg && (
        <div role="alert" className="mx-auto mt-4 w-full max-w-[1440px] px-6">
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        </div>
      )}

      {compareToast && (
        <div
          role="status"
          className="fixed bottom-20 right-6 z-50 rounded-lg border border-orange-500/60 bg-[#14161B] px-4 py-3 text-xs font-medium text-orange-300 shadow-xl"
        >
          {compareToast}
        </div>
      )}

      <div className="flex-1">
        {activeRoute === 'home' && (
          <>
            <HeroSection
              parts={parts}
              searchQuery={filters.search}
              selectedCategory={filters.category}
              onSearchChange={(search) => setFilters((prev) => ({ ...prev, search }))}
              onSelectCategory={(category) => setFilters((prev) => ({ ...prev, category }))}
              onSelectPart={handleSelectPart}
              onExploreCatalog={() => {
                const el = document.getElementById('katalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <CatalogSection
              allParts={parts}
              filteredParts={filteredParts}
              filters={filters}
              compareIds={compareIds}
              wishlistIds={wishlistIds}
              loading={loading}
              onUpdateFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onSelectPart={handleSelectPart}
              onToggleCompare={handleToggleCompare}
              onToggleWishlist={handleToggleWishlist}
              onOpenCompareView={() => handleNavigate('compare')}
            />
          </>
        )}

        {activeRoute === 'detail' && selectedPart && (
          <ProductDetailView
            part={selectedPart}
            isCompared={compareIds.includes(selectedPart.id)}
            isWishlisted={wishlistIds.includes(selectedPart.id)}
            onBack={() => handleNavigate('home', 'katalog-section')}
            onToggleCompare={handleToggleCompare}
            onToggleWishlist={handleToggleWishlist}
            onSubmitQuote={handleSubmitQuote}
          />
        )}

        {activeRoute === 'compare' && (
          <ComparisonView
            allParts={parts}
            comparedParts={comparedParts}
            onBack={() => handleNavigate('home', 'katalog-section')}
            onRemoveCompare={(id) =>
              setCompareIds((prev) => prev.filter((item) => item !== id))
            }
            onAddCompare={handleToggleCompare}
            onSelectPart={handleSelectPart}
          />
        )}

        {activeRoute === 'admin' && (
          <AdminDashboard
            parts={parts}
            analytics={analytics}
            quotes={quotes}
            onRefresh={loadData}
            onCreatePart={handleCreatePart}
            onUpdatePart={handleUpdatePart}
            onDeletePart={handleDeletePart}
            onBulkUpdate={handleBulkUpdate}
          />
        )}
      </div>

      {/* Slim Floating Comparison Bar (only on catalog home view when >= 1 item selected) */}
      {compareIds.length > 0 && activeRoute === 'home' && (
        <div className="sticky bottom-0 z-30 border-t border-white/15 bg-[#121419]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap tabular-nums">
                Komparasi ({compareIds.length}/3):
              </span>
              <span className="truncate text-xs text-zinc-400">
                {comparedParts.map((p) => p.name).join(' · ')}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-300 hover:text-zinc-100 cursor-pointer"
              >
                Bersihkan
              </button>
              <button
                type="button"
                disabled={compareIds.length < 2}
                onClick={() => handleNavigate('compare')}
                className="rounded-lg bg-orange-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Bandingkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      <WishlistDrawer
        open={wishlistOpen}
        items={wishlistItems}
        onClose={() => setWishlistOpen(false)}
        onSelectPart={handleSelectPart}
        onRemoveWishlist={handleToggleWishlist}
      />

      <footer className="border-t border-white/10 bg-[#0A0B0E] py-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-zinc-400">
          <div>
            <span className="font-display font-semibold text-zinc-200">KUROGARAGE</span>
            <span className="mx-2">·</span>
            <span>Atelier Modifikasi &amp; Suku Cadang Performa Tinggi · Jakarta Selatan</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('home', 'katalog-section')}
              className="hover:text-zinc-100 cursor-pointer"
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('compare')}
              className="hover:text-zinc-100 cursor-pointer"
            >
              Komparasi
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-zinc-100 cursor-pointer"
            >
              Admin CMS
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
