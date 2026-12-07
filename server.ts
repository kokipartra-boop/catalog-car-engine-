import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  adjustWishlistCount,
  bulkUpdateParts,
  createPart,
  createQuoteRequest,
  deletePart,
  getAnalyticsSummary,
  getDatabase,
  getPartById,
  getRawSqlBundle,
  incrementViewCount,
  listParts,
  listQuoteRequests,
  updatePart,
} from './database/db';
import type { PartPayload, QuoteRequest } from './src/types/catalog';

const PORT = 3000;

async function startServer(): Promise<void> {
  await getDatabase();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/parts', async (_req, res) => {
    try {
      const parts = await listParts();
      res.json({ parts });
    } catch (err) {
      console.error('GET /api/parts error:', err);
      res.status(500).json({ error: 'Gagal memuat daftar produk.' });
    }
  });

  app.get('/api/analytics', async (_req, res) => {
    try {
      const analytics = await getAnalyticsSummary();
      const quotes = await listQuoteRequests();
      res.json({ analytics, quotes });
    } catch (err) {
      console.error('GET /api/analytics error:', err);
      res.status(500).json({ error: 'Gagal memuat ringkasan analitik.' });
    }
  });

  app.get('/api/sql-export', (_req, res) => {
    try {
      res.json(getRawSqlBundle());
    } catch (err) {
      console.error('GET /api/sql-export error:', err);
      res.status(500).json({ error: 'Gagal membaca skema SQL.' });
    }
  });

  app.post('/api/parts', async (req, res) => {
    try {
      const body = req.body as Partial<PartPayload>;
      if (!body.name?.trim() || !body.brand?.trim() || !body.category || !body.price || body.price <= 0) {
        res.status(400).json({ error: 'Nama produk, merek, kategori, dan harga valid wajib diisi.' });
        return;
      }

      const payload: PartPayload = {
        name: body.name.trim(),
        brand: body.brand.trim(),
        category: body.category,
        vehicleType: body.vehicleType ?? 'Mobil',
        price: Math.round(Number(body.price)),
        stockStatus: body.stockStatus ?? 'Ready Stock',
        stockQty: Number(body.stockQty ?? (body.stockStatus === 'Pre-Order' ? 0 : 5)),
        finishes: Array.isArray(body.finishes) && body.finishes.length > 0 ? body.finishes : ['Matte Black'],
        compatibility: Array.isArray(body.compatibility) && body.compatibility.length > 0 ? body.compatibility : ['Universal Sport'],
        material: body.material?.trim() || 'Forged Alloy & Carbon Composite',
        weightKg: Number(body.weightKg ?? 5.0),
        dimensions: body.dimensions?.trim() || '60 × 30 × 20 cm',
        installDifficulty: body.installDifficulty ?? 'Plug & Play',
        installFee: Number(body.installFee ?? 1500000),
        hpGain: body.hpGain?.trim() || 'Custom Spec',
        beforeSpec: body.beforeSpec?.trim() || 'OEM Factory Part',
        afterSpec: body.afterSpec?.trim() || 'Kurogarage Custom Spec',
        description: body.description?.trim() || 'Suku cadang modifikasi performa tinggi bergaransi bengkel.',
        imageUrl: body.imageUrl?.trim() || '/src/assets/images/part_titanium_exhaust_1796619502467.jpg',
      };

      const created = await createPart(payload);
      res.status(201).json({ part: created });
    } catch (err) {
      console.error('POST /api/parts error:', err);
      res.status(500).json({ error: 'Gagal menambahkan produk.' });
    }
  });

  app.post('/api/parts/bulk', async (req, res) => {
    try {
      const { ids, priceMode, priceValue, stockStatus, stockQty } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: 'Pilih minimal satu produk untuk bulk update.' });
        return;
      }
      const updatedParts = await bulkUpdateParts({
        ids: ids.map(Number),
        priceMode,
        priceValue: typeof priceValue === 'number' ? priceValue : Number(priceValue),
        stockStatus,
        stockQty: typeof stockQty === 'number' ? stockQty : undefined,
      });
      res.json({ parts: updatedParts });
    } catch (err) {
      console.error('POST /api/parts/bulk error:', err);
      res.status(500).json({ error: 'Gagal menjalankan bulk update.' });
    }
  });

  app.put('/api/parts/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID produk tidak valid.' });
        return;
      }
      const updated = await updatePart(id, req.body);
      if (!updated) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      res.json({ part: updated });
    } catch (err) {
      console.error('PUT /api/parts/:id error:', err);
      res.status(500).json({ error: 'Gagal memperbarui produk.' });
    }
  });

  app.delete('/api/parts/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const deleted = await deletePart(id);
      if (!deleted) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/parts/:id error:', err);
      res.status(500).json({ error: 'Gagal menghapus produk.' });
    }
  });

  app.post('/api/parts/:id/view', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const part = await incrementViewCount(id);
      if (!part) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      res.json({ part });
    } catch (err) {
      console.error('POST /api/parts/:id/view error:', err);
      res.status(500).json({ error: 'Gagal mencatat view produk.' });
    }
  });

  app.post('/api/parts/:id/wishlist', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const action = req.body?.action === 'remove' ? 'remove' : 'add';
      const part = await adjustWishlistCount(id, action);
      if (!part) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      res.json({ part });
    } catch (err) {
      console.error('POST /api/parts/:id/wishlist error:', err);
      res.status(500).json({ error: 'Gagal memperbarui wishlist.' });
    }
  });

  app.post('/api/quotes', async (req, res) => {
    try {
      const body = req.body as Partial<QuoteRequest>;
      if (!body.partId || !body.customerName?.trim() || !body.whatsappNumber?.trim() || !body.vehicleModel?.trim()) {
        res.status(400).json({ error: 'Nama, nomor WhatsApp, dan model kendaraan wajib diisi.' });
        return;
      }
      const part = await getPartById(Number(body.partId));
      if (!part) {
        res.status(404).json({ error: 'Produk referensi tidak ditemukan.' });
        return;
      }
      const quote = await createQuoteRequest({
        partId: part.id,
        partName: part.name,
        customerName: body.customerName.trim(),
        whatsappNumber: body.whatsappNumber.trim(),
        vehicleModel: body.vehicleModel.trim(),
        selectedConfig: body.selectedConfig ?? {
          bodyColorId: 'matte-black',
          finish: part.finishes[0] ?? 'Matte Black',
          selectedAddonIds: [],
          includeWorkshopInstall: true,
        },
        estimatedTotal: Number(body.estimatedTotal ?? part.price),
        notes: body.notes?.trim() ?? '',
      });
      res.status(201).json({ quote });
    } catch (err) {
      console.error('POST /api/quotes error:', err);
      res.status(500).json({ error: 'Gagal mengirim permintaan penawaran bengkel.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KUROGARAGE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
