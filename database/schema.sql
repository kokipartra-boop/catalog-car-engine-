-- ============================================================================
-- KUROGARAGE — Automotive Custom & Modification Catalog SQL Schema
-- Compatible with SQLite (active Express runtime) & MySQL 8+ (notes inline)
-- ============================================================================

CREATE TABLE IF NOT EXISTS parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, -- MySQL: INT AUTO_INCREMENT PRIMARY KEY
  slug TEXT NOT NULL UNIQUE,            -- MySQL: VARCHAR(120) NOT NULL UNIQUE
  name TEXT NOT NULL,                   -- MySQL: VARCHAR(180) NOT NULL
  brand TEXT NOT NULL,                  -- MySQL: VARCHAR(100) NOT NULL
  category TEXT NOT NULL,               -- 'Exhaust System' | 'Body & Paint' | 'Suspension' | 'Velg & Ban' | 'Lighting'
  vehicle_type TEXT NOT NULL,           -- 'Mobil' | 'Motor'
  price INTEGER NOT NULL,               -- Harga dalam IDR (Rupiah)
  stock_status TEXT NOT NULL DEFAULT 'Ready Stock', -- 'Ready Stock' | 'Pre-Order'
  stock_qty INTEGER NOT NULL DEFAULT 5,
  finishes_json TEXT NOT NULL,          -- JSON array of available finishes: ["Matte Black", "Carbon", ...]
  compatibility_json TEXT NOT NULL,     -- JSON array of compatible vehicle models
  material TEXT NOT NULL,
  weight_kg REAL NOT NULL,
  dimensions TEXT NOT NULL,
  install_difficulty TEXT NOT NULL,     -- 'Plug & Play' | 'Custom Fitting'
  install_fee INTEGER NOT NULL DEFAULT 1500000,
  hp_gain TEXT NOT NULL DEFAULT '+0 HP',
  before_spec TEXT NOT NULL,
  after_spec TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 0,
  wishlist_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quote_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_code TEXT NOT NULL UNIQUE,
  part_id INTEGER NOT NULL,
  part_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  selected_config_json TEXT NOT NULL,
  estimated_total INTEGER NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (part_id) REFERENCES parts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  part_id INTEGER NOT NULL,
  event_type TEXT NOT NULL, -- 'view' | 'wishlist_add' | 'wishlist_remove' | 'compare'
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (part_id) REFERENCES parts(id) ON DELETE CASCADE
);
