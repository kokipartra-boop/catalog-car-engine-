import type {
  AddonOption,
  BodyColorOption,
  ConfiguratorState,
  FilterState,
  PartCategory,
  PartItem,
} from '../types/catalog';

export const CATEGORY_LIST: PartCategory[] = [
  'Exhaust System',
  'Body & Paint',
  'Suspension',
  'Velg & Ban',
  'Lighting',
];

export const BODY_COLOR_OPTIONS: BodyColorOption[] = [
  {
    id: 'matte-black',
    name: 'Matte Stealth Black',
    hex: '#191B20',
    accentHex: '#F97316',
    priceDelta: 0,
  },
  {
    id: 'nardo-grey',
    name: 'Nardo Slate Grey',
    hex: '#525866',
    accentHex: '#F59E0B',
    priceDelta: 4500000,
  },
  {
    id: 'burnt-copper',
    name: 'Burnt Copper Metallic',
    hex: '#9A441F',
    accentHex: '#FDBA74',
    priceDelta: 6200000,
  },
  {
    id: 'track-crimson',
    name: 'Crimson Track Red',
    hex: '#991B1B',
    accentHex: '#F97316',
    priceDelta: 5800000,
  },
];

export const FINISH_PRICE_DELTAS: Record<string, number> = {
  'Matte Black': 0,
  Carbon: 2800000,
  'Titanium Burnt': 2200000,
  'Bronze Satin': 1600000,
  'Anodized Amber': 1400000,
  Chrome: 1800000,
};

export const MOD_ADDONS: AddonOption[] = [
  {
    id: 'ecu-stage1',
    name: 'Remap ECU Stage 1 & Dyno Run',
    description: 'Kalibrasi AFR dan pengapian khusus setelah pemasangan part performa.',
    price: 4500000,
  },
  {
    id: 'ceramic-shield',
    name: 'Coating Keramik Proteksi Part',
    description: 'Lapisan tahan panas & anti-UV untuk finishing carbon dan titanium.',
    price: 1500000,
  },
  {
    id: 'titanium-hardware',
    name: 'Kit Baut Titanium & Gaskets',
    description: 'Set baut grade-5 tahan karat beserta gasket baru.',
    price: 950000,
  },
];

export const MAX_CATALOG_PRICE = 60000000;
export const WHATSAPP_HOTLINE = '6281290008899';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function extractUniqueVehicles(parts: PartItem[]): string[] {
  const set = new Set<string>();
  for (const part of parts) {
    for (const model of part.compatibility) {
      set.add(model);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function extractUniqueFinishes(parts: PartItem[]): string[] {
  const set = new Set<string>();
  for (const part of parts) {
    for (const f of part.finishes) {
      set.add(f);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterAndSortParts(parts: PartItem[], filters: FilterState): PartItem[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = parts.filter((part) => {
    if (q) {
      const haystack = [
        part.name,
        part.brand,
        part.category,
        part.vehicleType,
        part.material,
        ...part.compatibility,
        ...part.finishes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    if (filters.category && filters.category !== 'Semua' && part.category !== filters.category) {
      return false;
    }

    if (
      filters.vehicleModel &&
      filters.vehicleModel !== 'Semua' &&
      !part.compatibility.includes(filters.vehicleModel)
    ) {
      return false;
    }

    if (
      filters.finish &&
      filters.finish !== 'Semua' &&
      !part.finishes.includes(filters.finish)
    ) {
      return false;
    }

    if (
      filters.stockStatus &&
      filters.stockStatus !== 'Semua' &&
      part.stockStatus !== filters.stockStatus
    ) {
      return false;
    }

    if (part.price > filters.maxPrice) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'lowest_price':
      sorted.sort((a, b) => a.price - b.price || a.id - b.id);
      break;
    case 'highest_price':
      sorted.sort((a, b) => b.price - a.price || a.id - b.id);
      break;
    case 'newest':
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id
      );
      break;
    case 'most_popular':
    default:
      sorted.sort(
        (a, b) =>
          b.viewCount + b.wishlistCount * 2 - (a.viewCount + a.wishlistCount * 2) ||
          a.id - b.id
      );
      break;
  }

  return sorted;
}

export interface SearchSuggestion {
  type: 'part' | 'brand' | 'vehicle';
  label: string;
  sublabel: string;
  partId?: number;
}

export function getPredictiveSuggestions(
  parts: PartItem[],
  query: string,
  limit = 6
): SearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const suggestions: SearchSuggestion[] = [];
  const seenLabels = new Set<string>();

  for (const part of parts) {
    if (part.name.toLowerCase().includes(q) && !seenLabels.has(part.name)) {
      seenLabels.add(part.name);
      suggestions.push({
        type: 'part',
        label: part.name,
        sublabel: `${part.brand} · ${formatRupiah(part.price)}`,
        partId: part.id,
      });
    }
  }

  for (const part of parts) {
    if (part.brand.toLowerCase().includes(q) && !seenLabels.has(part.brand)) {
      seenLabels.add(part.brand);
      suggestions.push({
        type: 'brand',
        label: part.brand,
        sublabel: `Merek · ${part.category}`,
      });
    }
    for (const model of part.compatibility) {
      if (model.toLowerCase().includes(q) && !seenLabels.has(model)) {
        seenLabels.add(model);
        suggestions.push({
          type: 'vehicle',
          label: model,
          sublabel: 'Model Kendaraan Kompatibel',
        });
      }
    }
  }

  return suggestions.slice(0, limit);
}

export interface BuildCostBreakdown {
  basePrice: number;
  bodyColorCost: number;
  finishCost: number;
  addonsCost: number;
  installCost: number;
  totalEstimate: number;
}

export function calculateBuildEstimate(
  part: PartItem,
  config: ConfiguratorState
): BuildCostBreakdown {
  const colorObj = BODY_COLOR_OPTIONS.find((c) => c.id === config.bodyColorId);
  const bodyColorCost = colorObj ? colorObj.priceDelta : 0;
  const finishCost = FINISH_PRICE_DELTAS[config.finish] ?? 0;

  const addonsCost = config.selectedAddonIds.reduce((sum, id) => {
    const addon = MOD_ADDONS.find((a) => a.id === id);
    return sum + (addon ? addon.price : 0);
  }, 0);

  const installCost = config.includeWorkshopInstall ? part.installFee : 0;
  const totalEstimate = part.price + bodyColorCost + finishCost + addonsCost + installCost;

  return {
    basePrice: part.price,
    bodyColorCost,
    finishCost,
    addonsCost,
    installCost,
    totalEstimate,
  };
}

export function buildWhatsAppMessage(
  part: PartItem,
  config: ConfiguratorState,
  breakdown: BuildCostBreakdown
): string {
  const colorObj = BODY_COLOR_OPTIONS.find((c) => c.id === config.bodyColorId);
  const addonNames = config.selectedAddonIds
    .map((id) => MOD_ADDONS.find((a) => a.id === id)?.name)
    .filter(Boolean);

  const lines = [
    `Halo Tim KUROGARAGE, saya ingin konsultasi & pemesanan modifikasi:`,
    `- Produk: ${part.name} (${part.brand})`,
    `- Kategori: ${part.category} (${part.stockStatus})`,
    `- Finishing Part: ${config.finish}`,
    `- Warna Bodi Simulasi: ${colorObj?.name ?? 'Matte Stealth Black'}`,
    `- Tambahan Paket: ${addonNames.length > 0 ? addonNames.join(', ') : 'Tidak ada'}`,
    `- Pemasangan Bengkel: ${config.includeWorkshopInstall ? `Ya (${part.installDifficulty})` : 'Part Saja (Kirim)'}`,
    `- Estimasi Total: ${formatRupiah(breakdown.totalEstimate)}`,
    ``,
    `Mohon info ketersediaan jadwal pemasangan untuk kendaraan saya.`,
  ];

  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_HOTLINE}?text=${encodeURIComponent(message)}`;
}

export function toggleCompareSelection(
  currentIds: number[],
  targetId: number,
  maxItems = 3
): { nextIds: number[]; limitReached: boolean } {
  if (currentIds.includes(targetId)) {
    return {
      nextIds: currentIds.filter((id) => id !== targetId),
      limitReached: false,
    };
  }
  if (currentIds.length >= maxItems) {
    return {
      nextIds: currentIds,
      limitReached: true,
    };
  }
  return {
    nextIds: [...currentIds, targetId],
    limitReached: false,
  };
}

export function normalizeAngle(angleDeg: number): number {
  const mod = angleDeg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function angleToFrameIndex(angleDeg: number, totalFrames = 36): number {
  const normalized = normalizeAngle(angleDeg);
  const step = 360 / totalFrames;
  return (Math.round(normalized / step) % totalFrames) + 1;
}

export function getAngleLabel(angleDeg: number): string {
  const a = normalizeAngle(angleDeg);
  if (a < 23 || a >= 338) return 'Tampak Depan';
  if (a < 68) return 'Serong Depan Kanan';
  if (a < 113) return 'Samping Kanan';
  if (a < 158) return 'Serong Belakang Kanan';
  if (a < 203) return 'Tampak Belakang';
  if (a < 248) return 'Serong Belakang Kiri';
  if (a < 293) return 'Samping Kiri';
  return 'Serong Depan Kiri';
}
