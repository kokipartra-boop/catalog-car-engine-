import { SEED_PARTS } from '../data/seedParts';
import type {
  AnalyticsSummary,
  PartItem,
  PartPayload,
  QuoteRequest,
  StockStatus,
} from '../types/catalog';

const FALLBACK_PARTS_KEY = 'kurogarage_local_parts_v1';
const FALLBACK_QUOTES_KEY = 'kurogarage_local_quotes_v1';

async function tryFetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function readLocalParts(): PartItem[] {
  if (typeof window === 'undefined') return [...SEED_PARTS];
  try {
    const raw = window.localStorage.getItem(FALLBACK_PARTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PartItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [...SEED_PARTS];
}

function writeLocalParts(parts: PartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FALLBACK_PARTS_KEY, JSON.stringify(parts));
  } catch {
    // ignore storage errors
  }
}

function readLocalQuotes(): QuoteRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FALLBACK_QUOTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuoteRequest[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function writeLocalQuotes(quotes: QuoteRequest[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FALLBACK_QUOTES_KEY, JSON.stringify(quotes));
  } catch {
    // ignore storage errors
  }
}

export function computeAnalyticsFromParts(parts: PartItem[]): AnalyticsSummary {
  const readyStockCount = parts.filter((p) => p.stockStatus === 'Ready Stock').length;
  const preOrderCount = parts.filter((p) => p.stockStatus === 'Pre-Order').length;
  const totalViews = parts.reduce((sum, p) => sum + p.viewCount, 0);
  const totalWishlists = parts.reduce((sum, p) => sum + p.wishlistCount, 0);

  const topViewed = [...parts]
    .sort((a, b) => b.viewCount - a.viewCount || a.id - b.id)
    .slice(0, 5);

  const topWishlisted = [...parts]
    .sort((a, b) => b.wishlistCount - a.wishlistCount || a.id - b.id)
    .slice(0, 5);

  return {
    totalParts: parts.length,
    readyStockCount,
    preOrderCount,
    totalViews,
    totalWishlists,
    topViewed,
    topWishlisted,
  };
}

export async function apiFetchCatalog(): Promise<{
  parts: PartItem[];
  analytics: AnalyticsSummary;
  quotes: QuoteRequest[];
}> {
  const [partsData, analyticsData] = await Promise.all([
    tryFetchJson<{ parts: PartItem[] }>('/api/parts'),
    tryFetchJson<{ analytics: AnalyticsSummary; quotes: QuoteRequest[] }>('/api/analytics'),
  ]);

  if (partsData && Array.isArray(partsData.parts)) {
    return {
      parts: partsData.parts,
      analytics: analyticsData?.analytics ?? computeAnalyticsFromParts(partsData.parts),
      quotes: analyticsData?.quotes ?? [],
    };
  }

  const localParts = readLocalParts();
  return {
    parts: localParts,
    analytics: computeAnalyticsFromParts(localParts),
    quotes: readLocalQuotes(),
  };
}

export async function apiIncrementView(partId: number): Promise<PartItem | null> {
  const remote = await tryFetchJson<{ part: PartItem }>(`/api/parts/${partId}/view`, {
    method: 'POST',
  });
  if (remote?.part) return remote.part;

  const parts = readLocalParts();
  const next = parts.map((p) =>
    p.id === partId ? { ...p, viewCount: p.viewCount + 1 } : p
  );
  writeLocalParts(next);
  return next.find((p) => p.id === partId) ?? null;
}

export async function apiToggleWishlist(
  partId: number,
  action: 'add' | 'remove'
): Promise<PartItem | null> {
  const remote = await tryFetchJson<{ part: PartItem }>(`/api/parts/${partId}/wishlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (remote?.part) return remote.part;

  const parts = readLocalParts();
  const next = parts.map((p) =>
    p.id === partId
      ? {
          ...p,
          wishlistCount:
            action === 'add' ? p.wishlistCount + 1 : Math.max(0, p.wishlistCount - 1),
        }
      : p
  );
  writeLocalParts(next);
  return next.find((p) => p.id === partId) ?? null;
}

export async function apiCreatePart(payload: PartPayload): Promise<PartItem> {
  const remote = await tryFetchJson<{ part: PartItem }>('/api/parts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (remote?.part) return remote.part;

  const parts = readLocalParts();
  const maxId = parts.reduce((m, p) => Math.max(m, p.id), 0);
  const newPart: PartItem = {
    ...payload,
    id: maxId + 1,
    slug: `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
    viewCount: 0,
    wishlistCount: 0,
    createdAt: new Date().toISOString(),
  };
  writeLocalParts([newPart, ...parts]);
  return newPart;
}

export async function apiUpdatePart(
  id: number,
  payload: Partial<PartPayload>
): Promise<PartItem | null> {
  const remote = await tryFetchJson<{ part: PartItem }>(`/api/parts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (remote?.part) return remote.part;

  const parts = readLocalParts();
  let updatedItem: PartItem | null = null;
  const next = parts.map((p) => {
    if (p.id !== id) return p;
    updatedItem = { ...p, ...payload };
    return updatedItem;
  });
  writeLocalParts(next);
  return updatedItem;
}

export async function apiDeletePart(id: number): Promise<void> {
  const remote = await tryFetchJson<{ ok: boolean }>(`/api/parts/${id}`, {
    method: 'DELETE',
  });
  if (remote?.ok) return;

  const parts = readLocalParts();
  writeLocalParts(parts.filter((p) => p.id !== id));
}

export async function apiBulkUpdateParts(input: {
  ids: number[];
  priceMode: 'unchanged' | 'set_fixed' | 'percent_adjust';
  priceValue: number;
  stockStatus: StockStatus | 'unchanged';
}): Promise<PartItem[]> {
  const remote = await tryFetchJson<{ parts: PartItem[] }>('/api/parts/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (remote?.parts) return remote.parts;

  const parts = readLocalParts();
  const idSet = new Set(input.ids);
  const next = parts.map((p) => {
    if (!idSet.has(p.id)) return p;
    let nextPrice = p.price;
    if (input.priceMode === 'set_fixed' && input.priceValue > 0) {
      nextPrice = Math.round(input.priceValue);
    } else if (input.priceMode === 'percent_adjust') {
      nextPrice = Math.max(100000, Math.round(p.price * (1 + input.priceValue / 100)));
    }
    const nextStockStatus =
      input.stockStatus !== 'unchanged' ? input.stockStatus : p.stockStatus;
    const nextStockQty =
      nextStockStatus === 'Pre-Order' ? 0 : Math.max(1, p.stockQty);
    return {
      ...p,
      price: nextPrice,
      stockStatus: nextStockStatus,
      stockQty: nextStockQty,
    };
  });
  writeLocalParts(next);
  return next;
}

export async function apiSubmitQuote(quote: QuoteRequest): Promise<QuoteRequest> {
  const remote = await tryFetchJson<{ quote: QuoteRequest }>('/api/quotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(quote),
  });
  if (remote?.quote) return remote.quote;

  const quotes = readLocalQuotes();
  const created: QuoteRequest = {
    ...quote,
    id: quotes.length + 1,
    quoteCode: `KG-${Math.floor(100000 + Math.random() * 900000)}`,
    status: 'Menunggu Konfirmasi',
    createdAt: new Date().toISOString(),
  };
  writeLocalQuotes([created, ...quotes]);
  return created;
}

export async function apiFetchSqlBundle(): Promise<{
  schemaSql: string;
  seedSql: string;
}> {
  const remote = await tryFetchJson<{ schemaSql: string; seedSql: string }>(
    '/api/sql-export'
  );
  if (remote?.schemaSql && remote?.seedSql) {
    return remote;
  }
  try {
    const [{ default: schemaSql }, { default: seedSql }] = await Promise.all([
      import('../../database/schema.sql?raw'),
      import('../../database/seed.sql?raw'),
    ]);
    return { schemaSql, seedSql };
  } catch {
    return {
      schemaSql: '-- Lihat file /database/schema.sql di repositori proyek.',
      seedSql: '-- Lihat file /database/seed.sql di repositori proyek.',
    };
  }
}
