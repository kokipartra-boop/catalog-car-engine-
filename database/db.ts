import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database } from 'sql.js';
import type {
  AnalyticsSummary,
  PartItem,
  PartPayload,
  QuoteRequest,
  StockStatus,
} from '../src/types/catalog';

const DB_DIR = path.resolve(process.cwd(), 'database');
const DB_FILE = path.join(DB_DIR, 'kurogarage.sqlite');
const SCHEMA_FILE = path.join(DB_DIR, 'schema.sql');
const SEED_FILE = path.join(DB_DIR, 'seed.sql');

let dbInstance: Database | null = null;

function mapRowToPart(row: Record<string, unknown>): PartItem {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    brand: String(row.brand),
    category: row.category as PartItem['category'],
    vehicleType: row.vehicle_type as PartItem['vehicleType'],
    price: Number(row.price),
    stockStatus: row.stock_status as StockStatus,
    stockQty: Number(row.stock_qty),
    finishes: JSON.parse(String(row.finishes_json || '[]')),
    compatibility: JSON.parse(String(row.compatibility_json || '[]')),
    material: String(row.material),
    weightKg: Number(row.weight_kg),
    dimensions: String(row.dimensions),
    installDifficulty: row.install_difficulty as PartItem['installDifficulty'],
    installFee: Number(row.install_fee),
    hpGain: String(row.hp_gain),
    beforeSpec: String(row.before_spec),
    afterSpec: String(row.after_spec),
    description: String(row.description),
    imageUrl: String(row.image_url),
    viewCount: Number(row.view_count),
    wishlistCount: Number(row.wishlist_count),
    createdAt: String(row.created_at),
  };
}

function persistDb(db: Database): void {
  const binary = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(binary));
}

function queryAll(db: Database, sql: string, params: (string | number)[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: Record<string, unknown>[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(db: Database, sql: string, params: (string | number)[] = []): Record<string, unknown> | null {
  const rows = queryAll(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function getDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  const hasExistingFile = fs.existsSync(DB_FILE);

  if (hasExistingFile) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
  dbInstance.run(schemaSql);

  const countRow = queryOne(dbInstance, 'SELECT COUNT(*) AS cnt FROM parts');
  const partCount = countRow ? Number(countRow.cnt) : 0;

  if (partCount === 0) {
    const seedSql = fs.readFileSync(SEED_FILE, 'utf-8');
    dbInstance.run(seedSql);
    persistDb(dbInstance);
  } else if (!hasExistingFile) {
    persistDb(dbInstance);
  }

  return dbInstance;
}

export async function listParts(): Promise<PartItem[]> {
  const db = await getDatabase();
  const rows = queryAll(db, 'SELECT * FROM parts ORDER BY id DESC');
  return rows.map(mapRowToPart);
}

export async function getPartById(id: number): Promise<PartItem | null> {
  const db = await getDatabase();
  const row = queryOne(db, 'SELECT * FROM parts WHERE id = ?', [id]);
  return row ? mapRowToPart(row) : null;
}

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${base || 'part'}-${Date.now().toString(36)}`;
}

export async function createPart(payload: PartPayload): Promise<PartItem> {
  const db = await getDatabase();
  const slug = toSlug(payload.name);

  db.run(
    `INSERT INTO parts (
      slug, name, brand, category, vehicle_type, price, stock_status, stock_qty,
      finishes_json, compatibility_json, material, weight_kg, dimensions,
      install_difficulty, install_fee, hp_gain, before_spec, after_spec,
      description, image_url, view_count, wishlist_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
    [
      slug,
      payload.name,
      payload.brand,
      payload.category,
      payload.vehicleType,
      payload.price,
      payload.stockStatus,
      payload.stockQty,
      JSON.stringify(payload.finishes),
      JSON.stringify(payload.compatibility),
      payload.material,
      payload.weightKg,
      payload.dimensions,
      payload.installDifficulty,
      payload.installFee,
      payload.hpGain,
      payload.beforeSpec,
      payload.afterSpec,
      payload.description,
      payload.imageUrl,
    ]
  );

  const idRow = queryOne(db, 'SELECT last_insert_rowid() AS id');
  const insertedId = Number(idRow?.id);
  persistDb(db);

  const created = await getPartById(insertedId);
  if (!created) {
    throw new Error('Gagal membaca produk yang baru dibuat.');
  }
  return created;
}

export async function updatePart(id: number, payload: Partial<PartPayload>): Promise<PartItem | null> {
  const db = await getDatabase();
  const existing = await getPartById(id);
  if (!existing) return null;

  const merged: PartPayload = {
    name: payload.name ?? existing.name,
    brand: payload.brand ?? existing.brand,
    category: payload.category ?? existing.category,
    vehicleType: payload.vehicleType ?? existing.vehicleType,
    price: payload.price ?? existing.price,
    stockStatus: payload.stockStatus ?? existing.stockStatus,
    stockQty: payload.stockQty ?? existing.stockQty,
    finishes: payload.finishes ?? existing.finishes,
    compatibility: payload.compatibility ?? existing.compatibility,
    material: payload.material ?? existing.material,
    weightKg: payload.weightKg ?? existing.weightKg,
    dimensions: payload.dimensions ?? existing.dimensions,
    installDifficulty: payload.installDifficulty ?? existing.installDifficulty,
    installFee: payload.installFee ?? existing.installFee,
    hpGain: payload.hpGain ?? existing.hpGain,
    beforeSpec: payload.beforeSpec ?? existing.beforeSpec,
    afterSpec: payload.afterSpec ?? existing.afterSpec,
    description: payload.description ?? existing.description,
    imageUrl: payload.imageUrl ?? existing.imageUrl,
  };

  db.run(
    `UPDATE parts SET
      name = ?, brand = ?, category = ?, vehicle_type = ?, price = ?,
      stock_status = ?, stock_qty = ?, finishes_json = ?, compatibility_json = ?,
      material = ?, weight_kg = ?, dimensions = ?, install_difficulty = ?,
      install_fee = ?, hp_gain = ?, before_spec = ?, after_spec = ?,
      description = ?, image_url = ?
    WHERE id = ?`,
    [
      merged.name,
      merged.brand,
      merged.category,
      merged.vehicleType,
      merged.price,
      merged.stockStatus,
      merged.stockQty,
      JSON.stringify(merged.finishes),
      JSON.stringify(merged.compatibility),
      merged.material,
      merged.weightKg,
      merged.dimensions,
      merged.installDifficulty,
      merged.installFee,
      merged.hpGain,
      merged.beforeSpec,
      merged.afterSpec,
      merged.description,
      merged.imageUrl,
      id,
    ]
  );

  persistDb(db);
  return getPartById(id);
}

export async function deletePart(id: number): Promise<boolean> {
  const db = await getDatabase();
  const existing = await getPartById(id);
  if (!existing) return false;

  db.run('DELETE FROM parts WHERE id = ?', [id]);
  persistDb(db);
  return true;
}

export interface BulkUpdateInput {
  ids: number[];
  priceMode?: 'unchanged' | 'set_fixed' | 'percent_adjust';
  priceValue?: number;
  stockStatus?: StockStatus | 'unchanged';
  stockQty?: number;
}

export async function bulkUpdateParts(input: BulkUpdateInput): Promise<PartItem[]> {
  const db = await getDatabase();
  if (!input.ids.length) return [];

  for (const id of input.ids) {
    const existing = await getPartById(id);
    if (!existing) continue;

    let nextPrice = existing.price;
    if (input.priceMode === 'set_fixed' && typeof input.priceValue === 'number' && input.priceValue > 0) {
      nextPrice = Math.round(input.priceValue);
    } else if (input.priceMode === 'percent_adjust' && typeof input.priceValue === 'number') {
      nextPrice = Math.max(100000, Math.round(existing.price * (1 + input.priceValue / 100)));
    }

    const nextStockStatus =
      input.stockStatus && input.stockStatus !== 'unchanged'
        ? input.stockStatus
        : existing.stockStatus;

    const nextStockQty =
      typeof input.stockQty === 'number' && input.stockQty >= 0
        ? input.stockQty
        : nextStockStatus === 'Pre-Order'
          ? 0
          : Math.max(1, existing.stockQty);

    db.run(
      'UPDATE parts SET price = ?, stock_status = ?, stock_qty = ? WHERE id = ?',
      [nextPrice, nextStockStatus, nextStockQty, id]
    );
  }

  persistDb(db);
  return listParts();
}

export async function incrementViewCount(id: number): Promise<PartItem | null> {
  const db = await getDatabase();
  const existing = await getPartById(id);
  if (!existing) return null;

  db.run('UPDATE parts SET view_count = view_count + 1 WHERE id = ?', [id]);
  db.run('INSERT INTO analytics_events (part_id, event_type) VALUES (?, ?)', [id, 'view']);
  persistDb(db);
  return getPartById(id);
}

export async function adjustWishlistCount(id: number, action: 'add' | 'remove'): Promise<PartItem | null> {
  const db = await getDatabase();
  const existing = await getPartById(id);
  if (!existing) return null;

  if (action === 'add') {
    db.run('UPDATE parts SET wishlist_count = wishlist_count + 1 WHERE id = ?', [id]);
    db.run('INSERT INTO analytics_events (part_id, event_type) VALUES (?, ?)', [id, 'wishlist_add']);
  } else {
    db.run('UPDATE parts SET wishlist_count = MAX(0, wishlist_count - 1) WHERE id = ?', [id]);
    db.run('INSERT INTO analytics_events (part_id, event_type) VALUES (?, ?)', [id, 'wishlist_remove']);
  }

  persistDb(db);
  return getPartById(id);
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const db = await getDatabase();
  const stats = queryOne(
    db,
    `SELECT
      COUNT(*) AS total_parts,
      SUM(CASE WHEN stock_status = 'Ready Stock' THEN 1 ELSE 0 END) AS ready_count,
      SUM(CASE WHEN stock_status = 'Pre-Order' THEN 1 ELSE 0 END) AS preorder_count,
      COALESCE(SUM(view_count), 0) AS total_views,
      COALESCE(SUM(wishlist_count), 0) AS total_wishlists
    FROM parts`
  );

  const topViewedRows = queryAll(
    db,
    'SELECT * FROM parts ORDER BY view_count DESC, id ASC LIMIT 5'
  );
  const topWishlistedRows = queryAll(
    db,
    'SELECT * FROM parts ORDER BY wishlist_count DESC, id ASC LIMIT 5'
  );

  return {
    totalParts: Number(stats?.total_parts ?? 0),
    readyStockCount: Number(stats?.ready_count ?? 0),
    preOrderCount: Number(stats?.preorder_count ?? 0),
    totalViews: Number(stats?.total_views ?? 0),
    totalWishlists: Number(stats?.total_wishlists ?? 0),
    topViewed: topViewedRows.map(mapRowToPart),
    topWishlisted: topWishlistedRows.map(mapRowToPart),
  };
}

export async function createQuoteRequest(req: QuoteRequest): Promise<QuoteRequest> {
  const db = await getDatabase();
  const quoteCode = `KG-${Math.floor(100000 + Math.random() * 900000)}`;

  db.run(
    `INSERT INTO quote_requests (
      quote_code, part_id, part_name, customer_name, whatsapp_number,
      vehicle_model, selected_config_json, estimated_total, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      quoteCode,
      req.partId,
      req.partName,
      req.customerName,
      req.whatsappNumber,
      req.vehicleModel,
      JSON.stringify(req.selectedConfig),
      req.estimatedTotal,
      req.notes || '',
    ]
  );

  const idRow = queryOne(db, 'SELECT last_insert_rowid() AS id');
  persistDb(db);

  return {
    ...req,
    id: Number(idRow?.id),
    quoteCode,
    status: 'Menunggu Konfirmasi',
    createdAt: new Date().toISOString(),
  };
}

export async function listQuoteRequests(): Promise<QuoteRequest[]> {
  const db = await getDatabase();
  const rows = queryAll(db, 'SELECT * FROM quote_requests ORDER BY id DESC LIMIT 20');
  return rows.map((row) => ({
    id: Number(row.id),
    quoteCode: String(row.quote_code),
    partId: Number(row.part_id),
    partName: String(row.part_name),
    customerName: String(row.customer_name),
    whatsappNumber: String(row.whatsapp_number),
    vehicleModel: String(row.vehicle_model),
    selectedConfig: JSON.parse(String(row.selected_config_json || '{}')),
    estimatedTotal: Number(row.estimated_total),
    notes: String(row.notes || ''),
    status: String(row.status),
    createdAt: String(row.created_at),
  }));
}

export function getRawSqlBundle(): { schemaSql: string; seedSql: string } {
  return {
    schemaSql: fs.readFileSync(SCHEMA_FILE, 'utf-8'),
    seedSql: fs.readFileSync(SEED_FILE, 'utf-8'),
  };
}
