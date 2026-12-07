export type PartCategory =
  | 'Exhaust System'
  | 'Body & Paint'
  | 'Suspension'
  | 'Velg & Ban'
  | 'Lighting';

export type StockStatus = 'Ready Stock' | 'Pre-Order';

export type InstallDifficulty = 'Plug & Play' | 'Custom Fitting';

export type VehicleType = 'Mobil' | 'Motor';

export type SortOption =
  | 'most_popular'
  | 'lowest_price'
  | 'highest_price'
  | 'newest';

export interface PartItem {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: PartCategory;
  vehicleType: VehicleType;
  price: number;
  stockStatus: StockStatus;
  stockQty: number;
  finishes: string[];
  compatibility: string[];
  material: string;
  weightKg: number;
  dimensions: string;
  installDifficulty: InstallDifficulty;
  installFee: number;
  hpGain: string;
  beforeSpec: string;
  afterSpec: string;
  description: string;
  imageUrl: string;
  viewCount: number;
  wishlistCount: number;
  createdAt: string;
}

export interface PartPayload {
  name: string;
  brand: string;
  category: PartCategory;
  vehicleType: VehicleType;
  price: number;
  stockStatus: StockStatus;
  stockQty: number;
  finishes: string[];
  compatibility: string[];
  material: string;
  weightKg: number;
  dimensions: string;
  installDifficulty: InstallDifficulty;
  installFee: number;
  hpGain: string;
  beforeSpec: string;
  afterSpec: string;
  description: string;
  imageUrl: string;
}

export interface FilterState {
  search: string;
  category: string;
  vehicleModel: string;
  finish: string;
  stockStatus: string;
  maxPrice: number;
  sortBy: SortOption;
}

export interface BodyColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  priceDelta: number;
}

export interface AddonOption {
  id: string;
  name: string;
  description: string;
  price: number;
}

export interface ConfiguratorState {
  bodyColorId: string;
  finish: string;
  selectedAddonIds: string[];
  includeWorkshopInstall: boolean;
}

export interface AnalyticsSummary {
  totalParts: number;
  readyStockCount: number;
  preOrderCount: number;
  totalViews: number;
  totalWishlists: number;
  topViewed: PartItem[];
  topWishlisted: PartItem[];
}

export interface QuoteRequest {
  id?: number;
  quoteCode?: string;
  partId: number;
  partName: string;
  customerName: string;
  whatsappNumber: string;
  vehicleModel: string;
  selectedConfig: ConfiguratorState;
  estimatedTotal: number;
  notes: string;
  status?: string;
  createdAt?: string;
}
