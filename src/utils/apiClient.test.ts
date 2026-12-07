import test from 'node:test';
import assert from 'node:assert/strict';
import {
  apiBulkUpdateParts,
  apiCreatePart,
  apiDeletePart,
  apiFetchCatalog,
  apiSubmitQuote,
  computeAnalyticsFromParts,
} from './apiClient';
import { SEED_PARTS } from '../data/seedParts';

test('computeAnalyticsFromParts computes counts and Top 5 lists accurately', () => {
  const analytics = computeAnalyticsFromParts(SEED_PARTS);
  assert.equal(analytics.totalParts, 10);
  assert.equal(analytics.readyStockCount, 7);
  assert.equal(analytics.preOrderCount, 3);
  assert.equal(analytics.topViewed.length, 5);
  assert.equal(analytics.topWishlisted.length, 5);
  assert.ok(analytics.topViewed[0].viewCount >= analytics.topViewed[1].viewCount);
  assert.ok(analytics.topWishlisted[0].wishlistCount >= analytics.topWishlisted[1].wishlistCount);
});

test('apiFetchCatalog falls back to 10 seeded parts when /api/parts returns 404 or HTML on static hosting', async () => {
  const originalFetch = globalThis.fetch;

  // Simulate Vercel static hosting returning 404 or index.html (text/html)
  globalThis.fetch = (async () =>
    new Response('<!doctype html><html></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch;

  try {
    const result = await apiFetchCatalog();
    assert.equal(result.parts.length, 10);
    assert.equal(result.analytics.totalParts, 10);
    assert.equal(result.parts[0].name, SEED_PARTS[0].name);

    // Also test CRUD fallback when API is absent
    const created = await apiCreatePart({
      ...SEED_PARTS[0],
      name: 'Vercel Fallback Test Part',
    });
    assert.equal(created.name, 'Vercel Fallback Test Part');

    const bulkUpdated = await apiBulkUpdateParts({
      ids: [1],
      priceMode: 'percent_adjust',
      priceValue: 10,
      stockStatus: 'Pre-Order',
    });
    assert.equal(bulkUpdated.length, 10);

    await apiDeletePart(1);

    const quote = await apiSubmitQuote({
      partId: 2,
      partName: SEED_PARTS[1].name,
      customerName: 'Budi',
      whatsappNumber: '08123456789',
      vehicleModel: 'GT-R R35',
      selectedConfig: {
        bodyColorId: 'matte-black',
        finish: 'Matte Black',
        selectedAddonIds: [],
        includeWorkshopInstall: true,
      },
      estimatedTotal: 46000000,
      notes: '',
    });
    assert.match(quote.quoteCode ?? '', /^KG-\d{6}$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
