import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angleToFrameIndex,
  buildWhatsAppMessage,
  calculateBuildEstimate,
  filterAndSortParts,
  formatRupiah,
  getAngleLabel,
  getPredictiveSuggestions,
  toggleCompareSelection,
} from './catalogLogic';
import type { FilterState, PartItem } from '../types/catalog';

const SAMPLE_PARTS: PartItem[] = [
  {
    id: 1,
    slug: 'titanium-exhaust',
    name: 'Kurogane Full Titanium Exhaust',
    brand: 'Kurogane Lab',
    category: 'Exhaust System',
    vehicleType: 'Mobil',
    price: 28500000,
    stockStatus: 'Ready Stock',
    stockQty: 4,
    finishes: ['Titanium Burnt', 'Matte Black'],
    compatibility: ['Honda Civic Type R FL5', 'Toyota GR Corolla'],
    material: 'Grade-5 Titanium',
    weightKg: 7.8,
    dimensions: '148 x 42 x 28 cm',
    installDifficulty: 'Plug & Play',
    installFee: 1800000,
    hpGain: '+18 HP',
    beforeSpec: 'OEM Steel',
    afterSpec: 'Full Titanium',
    description: 'Exhaust system',
    imageUrl: '/img1.jpg',
    viewCount: 400,
    wishlistCount: 90,
    createdAt: '2026-11-10 09:00:00',
  },
  {
    id: 2,
    slug: 'forged-wheels',
    name: 'Volk Forged Wheel Set',
    brand: 'Rays Studio',
    category: 'Velg & Ban',
    vehicleType: 'Mobil',
    price: 46000000,
    stockStatus: 'Pre-Order',
    stockQty: 0,
    finishes: ['Matte Black', 'Chrome'],
    compatibility: ['Nissan GT-R R35'],
    material: 'Forged Aluminum',
    weightKg: 8.4,
    dimensions: '19 x 9.5J',
    installDifficulty: 'Plug & Play',
    installFee: 1200000,
    hpGain: '-14 kg',
    beforeSpec: 'OEM Cast',
    afterSpec: 'Forged Monoblock',
    description: 'Forged wheels',
    imageUrl: '/img2.jpg',
    viewCount: 512,
    wishlistCount: 120,
    createdAt: '2026-12-01 09:00:00',
  },
  {
    id: 3,
    slug: 'matrix-headlight',
    name: 'Obsidian Matrix LED Headlight',
    brand: 'Lumix',
    category: 'Lighting',
    vehicleType: 'Mobil',
    price: 16900000,
    stockStatus: 'Ready Stock',
    stockQty: 7,
    finishes: ['Matte Black'],
    compatibility: ['BMW M4 G82', 'Honda Civic Type R FL5'],
    material: 'Polycarbonate',
    weightKg: 4.3,
    dimensions: '54 x 32 x 26 cm',
    installDifficulty: 'Plug & Play',
    installFee: 950000,
    hpGain: '6200 Lm',
    beforeSpec: 'Halogen',
    afterSpec: 'Matrix LED',
    description: 'Headlight',
    imageUrl: '/img3.jpg',
    viewCount: 250,
    wishlistCount: 40,
    createdAt: '2026-11-25 09:00:00',
  },
];

const DEFAULT_FILTERS: FilterState = {
  search: '',
  category: 'Semua',
  vehicleModel: 'Semua',
  finish: 'Semua',
  stockStatus: 'Semua',
  maxPrice: 60000000,
  sortBy: 'most_popular',
};

test('formatRupiah formats Indonesian currency cleanly', () => {
  assert.equal(formatRupiah(28500000), 'Rp 28.500.000');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('filterAndSortParts filters by search, category, vehicle, finish, stock, and price', () => {
  const bySearch = filterAndSortParts(SAMPLE_PARTS, { ...DEFAULT_FILTERS, search: 'civic' });
  assert.deepEqual(bySearch.map((p) => p.id), [1, 3]);

  const byCategory = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    category: 'Velg & Ban',
  });
  assert.deepEqual(byCategory.map((p) => p.id), [2]);

  const byMaxPrice = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    maxPrice: 20000000,
  });
  assert.deepEqual(byMaxPrice.map((p) => p.id), [3]);

  const byPreOrder = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    stockStatus: 'Pre-Order',
  });
  assert.deepEqual(byPreOrder.map((p) => p.id), [2]);
});

test('filterAndSortParts sorts correctly for all sort modes', () => {
  const lowToHigh = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    sortBy: 'lowest_price',
  });
  assert.deepEqual(lowToHigh.map((p) => p.id), [3, 1, 2]);

  const highToLow = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    sortBy: 'highest_price',
  });
  assert.deepEqual(highToLow.map((p) => p.id), [2, 1, 3]);

  const newest = filterAndSortParts(SAMPLE_PARTS, {
    ...DEFAULT_FILTERS,
    sortBy: 'newest',
  });
  assert.deepEqual(newest.map((p) => p.id), [2, 3, 1]);
});

test('getPredictiveSuggestions returns matching part, brand, and vehicle suggestions', () => {
  const results = getPredictiveSuggestions(SAMPLE_PARTS, 'Civic');
  assert.equal(results.length, 1);
  assert.equal(results[0].type, 'vehicle');
  assert.equal(results[0].label, 'Honda Civic Type R FL5');
});

test('calculateBuildEstimate computes base + body color + finish + addons + install', () => {
  const breakdown = calculateBuildEstimate(SAMPLE_PARTS[0], {
    bodyColorId: 'nardo-grey', // +4.500.000
    finish: 'Titanium Burnt', // +2.200.000
    selectedAddonIds: ['ecu-stage1'], // +4.500.000
    includeWorkshopInstall: true, // +1.800.000
  });

  assert.equal(breakdown.basePrice, 28500000);
  assert.equal(breakdown.bodyColorCost, 4500000);
  assert.equal(breakdown.finishCost, 2200000);
  assert.equal(breakdown.addonsCost, 4500000);
  assert.equal(breakdown.installCost, 1800000);
  assert.equal(breakdown.totalEstimate, 41500000);
});

test('buildWhatsAppMessage includes selected part, finish, and formatted estimate', () => {
  const config = {
    bodyColorId: 'matte-black',
    finish: 'Titanium Burnt',
    selectedAddonIds: ['ceramic-shield'],
    includeWorkshopInstall: true,
  };
  const breakdown = calculateBuildEstimate(SAMPLE_PARTS[0], config);
  const msg = buildWhatsAppMessage(SAMPLE_PARTS[0], config, breakdown);

  assert.match(msg, /Kurogane Full Titanium Exhaust/);
  assert.match(msg, /Titanium Burnt/);
  assert.match(msg, /Coating Keramik Proteksi Part/);
  assert.match(msg, /Rp 34\.000\.000/);
});

test('toggleCompareSelection enforces max 3 items and allows deselection', () => {
  let state = toggleCompareSelection([], 1);
  assert.deepEqual(state.nextIds, [1]);
  state = toggleCompareSelection(state.nextIds, 2);
  state = toggleCompareSelection(state.nextIds, 3);
  assert.deepEqual(state.nextIds, [1, 2, 3]);

  const blocked = toggleCompareSelection(state.nextIds, 4);
  assert.equal(blocked.limitReached, true);
  assert.deepEqual(blocked.nextIds, [1, 2, 3]);

  const removed = toggleCompareSelection(blocked.nextIds, 2);
  assert.equal(removed.limitReached, false);
  assert.deepEqual(removed.nextIds, [1, 3]);
});

test('360 turntable math converts degrees to frame index and orientation label', () => {
  assert.equal(angleToFrameIndex(0, 36), 1);
  assert.equal(angleToFrameIndex(180, 36), 19);
  assert.equal(angleToFrameIndex(360, 36), 1);
  assert.equal(getAngleLabel(0), 'Tampak Depan');
  assert.equal(getAngleLabel(90), 'Samping Kanan');
  assert.equal(getAngleLabel(180), 'Tampak Belakang');
  assert.equal(getAngleLabel(270), 'Samping Kiri');
});
