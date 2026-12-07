import { Check, Copy, Database, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AnalyticsSummary,
  InstallDifficulty,
  PartCategory,
  PartItem,
  PartPayload,
  QuoteRequest,
  StockStatus,
  VehicleType,
} from '../types/catalog';
import { apiFetchSqlBundle } from '../utils/apiClient';
import { CATEGORY_LIST, formatRupiah } from '../utils/catalogLogic';

interface AdminDashboardProps {
  parts: PartItem[];
  analytics: AnalyticsSummary | null;
  quotes: QuoteRequest[];
  onRefresh: () => Promise<void>;
  onCreatePart: (payload: PartPayload) => Promise<void>;
  onUpdatePart: (id: number, payload: Partial<PartPayload>) => Promise<void>;
  onDeletePart: (id: number) => Promise<void>;
  onBulkUpdate: (input: {
    ids: number[];
    priceMode: 'unchanged' | 'set_fixed' | 'percent_adjust';
    priceValue: number;
    stockStatus: StockStatus | 'unchanged';
  }) => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: 'Exhaust Titanium Studio',
    url: '/src/assets/images/part_titanium_exhaust_1796619502467.jpg',
  },
  {
    label: 'Forged Monoblock Wheel',
    url: '/src/assets/images/part_forged_wheels_1796619503088.jpg',
  },
  {
    label: '2-Way Coilover Kit',
    url: '/src/assets/images/part_coilover_suspension_1796619503178.jpg',
  },
  {
    label: 'Dry Carbon GT Aero',
    url: '/src/assets/images/part_carbon_aero_1796619503059.jpg',
  },
  {
    label: 'Sequential Matrix LED',
    url: '/src/assets/images/part_matrix_lighting_1796619503443.jpg',
  },
  {
    label: 'Matte Stealth Widebody',
    url: '/src/assets/images/hero_custom_coupe_1796619502293.jpg',
  },
];

type AdminTab = 'catalog' | 'quotes' | 'sql';

export function AdminDashboard({
  parts,
  analytics,
  quotes,
  onCreatePart,
  onUpdatePart,
  onDeletePart,
  onBulkUpdate,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('catalog');
  const [adminSearch, setAdminSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Bulk Update controls
  const [bulkPriceMode, setBulkPriceMode] = useState<'unchanged' | 'set_fixed' | 'percent_adjust'>(
    'unchanged'
  );
  const [bulkPriceValue, setBulkPriceValue] = useState<string>('0');
  const [bulkStockStatus, setBulkStockStatus] = useState<StockStatus | 'unchanged'>('unchanged');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Delete inline confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Add/Edit Modal
  const [editingPart, setEditingPart] = useState<PartItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<PartCategory>('Exhaust System');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Mobil');
  const [price, setPrice] = useState('');
  const [stockStatus, setStockStatus] = useState<StockStatus>('Ready Stock');
  const [stockQty, setStockQty] = useState('5');
  const [finishesText, setFinishesText] = useState('Matte Black, Carbon');
  const [compatibilityText, setCompatibilityText] = useState('Honda Civic Type R FL5, BMW M4 G82');
  const [material, setMaterial] = useState('');
  const [weightKg, setWeightKg] = useState('6.5');
  const [dimensions, setDimensions] = useState('120 × 35 × 22 cm');
  const [installDifficulty, setInstallDifficulty] = useState<InstallDifficulty>('Plug & Play');
  const [installFee, setInstallFee] = useState('1500000');
  const [hpGain, setHpGain] = useState('+12 HP');
  const [beforeSpec, setBeforeSpec] = useState('OEM Standard Spec');
  const [afterSpec, setAfterSpec] = useState('Kurogarage Performance Spec');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);

  // SQL Viewer
  const [sqlBundle, setSqlBundle] = useState<{ schemaSql: string; seedSql: string } | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);

  useEffect(() => {
    if (activeTab === 'sql' && !sqlBundle) {
      apiFetchSqlBundle()
        .then((data) => setSqlBundle(data))
        .catch(() => {});
    }
  }, [activeTab, sqlBundle]);

  const filteredRows = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return parts;
    return parts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [parts, adminSearch]);

  const openCreateModal = () => {
    setEditingPart(null);
    setName('');
    setBrand('');
    setCategory('Exhaust System');
    setVehicleType('Mobil');
    setPrice('22500000');
    setStockStatus('Ready Stock');
    setStockQty('5');
    setFinishesText('Matte Black, Carbon');
    setCompatibilityText('Honda Civic Type R FL5, Toyota GR Yaris');
    setMaterial('Grade-5 Titanium & Carbon');
    setWeightKg('6.5');
    setDimensions('120 × 35 × 22 cm');
    setInstallDifficulty('Plug & Play');
    setInstallFee('1500000');
    setHpGain('+15 HP');
    setBeforeSpec('OEM Factory Part');
    setAfterSpec('Kurogarage Custom Spec');
    setDescription('');
    setImageUrl(IMAGE_PRESETS[0].url);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (part: PartItem) => {
    setEditingPart(part);
    setName(part.name);
    setBrand(part.brand);
    setCategory(part.category);
    setVehicleType(part.vehicleType);
    setPrice(String(part.price));
    setStockStatus(part.stockStatus);
    setStockQty(String(part.stockQty));
    setFinishesText(part.finishes.join(', '));
    setCompatibilityText(part.compatibility.join(', '));
    setMaterial(part.material);
    setWeightKg(String(part.weightKg));
    setDimensions(part.dimensions);
    setInstallDifficulty(part.installDifficulty);
    setInstallFee(String(part.installFee));
    setHpGain(part.hpGain);
    setBeforeSpec(part.beforeSpec);
    setAfterSpec(part.afterSpec);
    setDescription(part.description);
    setImageUrl(part.imageUrl);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedPrice = Number(price);
    if (!name.trim() || !brand.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Nama produk, merek, dan harga valid (> 0) wajib diisi.');
      return;
    }

    const payload: PartPayload = {
      name: name.trim(),
      brand: brand.trim(),
      category,
      vehicleType,
      price: Math.round(parsedPrice),
      stockStatus,
      stockQty: Math.max(0, Number(stockQty) || 0),
      finishes: finishesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      compatibility: compatibilityText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      material: material.trim() || 'Forged Aluminum & Carbon',
      weightKg: Math.max(0.1, Number(weightKg) || 1),
      dimensions: dimensions.trim() || '60 × 30 × 20 cm',
      installDifficulty,
      installFee: Math.max(0, Number(installFee) || 0),
      hpGain: hpGain.trim() || 'Custom Spec',
      beforeSpec: beforeSpec.trim() || 'OEM Standard',
      afterSpec: afterSpec.trim() || 'Kurogarage Custom Spec',
      description: description.trim() || 'Komponen modifikasi performa tinggi.',
      imageUrl,
    };

    setSaving(true);
    try {
      if (editingPart) {
        await onUpdatePart(editingPart.id, payload);
      } else {
        await onCreatePart(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSaving(false);
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRows.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRows.map((p) => p.id));
    }
  };

  const handleApplyBulk = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkUpdate({
        ids: selectedIds,
        priceMode: bulkPriceMode,
        priceValue: Number(bulkPriceValue) || 0,
        stockStatus: bulkStockStatus,
      });
      setSelectedIds([]);
      setBulkPriceMode('unchanged');
      setBulkPriceValue('0');
      setBulkStockStatus('unchanged');
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-orange-400">Panel Admin &amp; CMS Katalog</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
            Manajemen Katalog &amp; Analitik Bengkel
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Produk Baru</span>
        </button>
      </div>

      {/* KPI Metrics Row */}
      {analytics && (
        <section aria-label="Ringkasan statistik katalog" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-4">
            <span className="text-xs text-zinc-400">Total Produk</span>
            <p className="mt-1 font-mono text-2xl font-bold text-zinc-50 tabular-nums">
              {analytics.totalParts}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-4">
            <span className="text-xs text-zinc-400">Ready Stock</span>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {analytics.readyStockCount}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-4">
            <span className="text-xs text-zinc-400">Pre-Order</span>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
              {analytics.preOrderCount}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-4">
            <span className="text-xs text-zinc-400">Total Tayangan Produk</span>
            <p className="mt-1 font-mono text-2xl font-bold text-zinc-50 tabular-nums">
              {analytics.totalViews.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-4 col-span-2 lg:col-span-1">
            <span className="text-xs text-zinc-400">Total Disimpan Wishlist</span>
            <p className="mt-1 font-mono text-2xl font-bold text-orange-400 tabular-nums">
              {analytics.totalWishlists.toLocaleString('id-ID')}
            </p>
          </div>
        </section>
      )}

      {/* Analytics Top 5 Summary */}
      {analytics && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#14161B] p-5">
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Top 5 Produk Paling Sering Dilihat
            </h2>
            <ol className="mt-4 divide-y divide-white/5 text-sm">
              {analytics.topViewed.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-zinc-500 tabular-nums w-5">
                      0{idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-100">{item.name}</p>
                      <p className="text-xs text-zinc-400">{item.category}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-zinc-200 tabular-nums shrink-0">
                    {item.viewCount.toLocaleString('id-ID')} views
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#14161B] p-5">
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Top 5 Produk Paling Sering Masuk Wishlist
            </h2>
            <ol className="mt-4 divide-y divide-white/5 text-sm">
              {analytics.topWishlisted.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-zinc-500 tabular-nums w-5">
                      0{idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-100">{item.name}</p>
                      <p className="text-xs text-zinc-400">{formatRupiah(item.price)}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-orange-400 tabular-nums shrink-0">
                    {item.wishlistCount.toLocaleString('id-ID')} wishlist
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
        <div role="tablist" className="inline-flex rounded-lg border border-white/10 bg-[#14161B] p-1">
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'catalog'}
            onClick={() => setActiveTab('catalog')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-orange-500 text-zinc-950 font-semibold'
                : 'text-zinc-300 hover:text-zinc-100'
            }`}
          >
            Katalog &amp; Bulk Update ({parts.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'quotes'}
            onClick={() => setActiveTab('quotes')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium cursor-pointer ${
              activeTab === 'quotes'
                ? 'bg-orange-500 text-zinc-950 font-semibold'
                : 'text-zinc-300 hover:text-zinc-100'
            }`}
          >
            Permintaan Penawaran ({quotes.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'sql'}
            onClick={() => setActiveTab('sql')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-medium cursor-pointer ${
              activeTab === 'sql'
                ? 'bg-orange-500 text-zinc-950 font-semibold'
                : 'text-zinc-300 hover:text-zinc-100'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>Struktur SQL</span>
          </button>
        </div>

        {activeTab === 'catalog' && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Cari produk di tabel..."
              className="w-full rounded-lg border border-white/15 bg-[#14161B] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Tab 1: Catalog CRUD + Bulk Update */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-orange-500/50 bg-orange-500/10 p-4">
              <span className="text-xs font-semibold text-orange-200 tabular-nums">
                {selectedIds.length} produk dipilih untuk Bulk Update
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Mode ubah harga massal"
                  value={bulkPriceMode}
                  onChange={(e) =>
                    setBulkPriceMode(
                      e.target.value as 'unchanged' | 'set_fixed' | 'percent_adjust'
                    )
                  }
                  className="rounded-lg border border-white/15 bg-[#14161B] px-3 py-1.5 text-xs text-zinc-100"
                >
                  <option value="unchanged">Harga Tidak Diubah</option>
                  <option value="percent_adjust">Ubah Harga (%)</option>
                  <option value="set_fixed">Set Harga Tetap (Rp)</option>
                </select>

                {bulkPriceMode !== 'unchanged' && (
                  <input
                    type="number"
                    aria-label="Nilai perubahan harga massal"
                    value={bulkPriceValue}
                    onChange={(e) => setBulkPriceValue(e.target.value)}
                    placeholder={bulkPriceMode === 'percent_adjust' ? 'Misal -10 atau 5' : 'Nominal Rp'}
                    className="w-36 rounded-lg border border-white/15 bg-[#14161B] px-3 py-1.5 font-mono text-xs text-zinc-100"
                  />
                )}

                <select
                  aria-label="Ubah status stok massal"
                  value={bulkStockStatus}
                  onChange={(e) => setBulkStockStatus(e.target.value as StockStatus | 'unchanged')}
                  className="rounded-lg border border-white/15 bg-[#14161B] px-3 py-1.5 text-xs text-zinc-100"
                >
                  <option value="unchanged">Stok Tidak Diubah</option>
                  <option value="Ready Stock">Set Ready Stock</option>
                  <option value="Pre-Order">Set Pre-Order</option>
                </select>

                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={handleApplyBulk}
                  className="rounded-lg bg-orange-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                >
                  {bulkBusy ? 'Memproses...' : 'Terapkan Bulk Update'}
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#14161B]">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#111318] text-zinc-400">
                  <th className="w-10 p-3.5">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua produk"
                      checked={
                        filteredRows.length > 0 && selectedIds.length === filteredRows.length
                      }
                      onChange={toggleSelectAll}
                      className="h-4 w-4 accent-orange-500 cursor-pointer"
                    />
                  </th>
                  <th className="p-3.5 font-medium">Produk &amp; Merek</th>
                  <th className="p-3.5 font-medium">Kategori</th>
                  <th className="p-3.5 font-medium text-right">Harga</th>
                  <th className="p-3.5 font-medium">Status Stok</th>
                  <th className="p-3.5 font-medium text-right">Views / Wishlist</th>
                  <th className="p-3.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredRows.map((part) => (
                  <tr key={part.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${part.name}`}
                        checked={selectedIds.includes(part.id)}
                        onChange={() => toggleSelectRow(part.id)}
                        className="h-4 w-4 accent-orange-500 cursor-pointer"
                      />
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={part.imageUrl}
                          alt={part.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-14 rounded object-cover border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-100 truncate max-w-[260px]">
                            {part.name}
                          </p>
                          <p className="text-zinc-400">
                            {part.brand} · {part.vehicleType}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-zinc-300">{part.category}</td>
                    <td className="p-3.5 text-right font-mono font-medium text-zinc-100 tabular-nums">
                      {formatRupiah(part.price)}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`font-medium ${
                          part.stockStatus === 'Ready Stock' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {part.stockStatus} ({part.stockQty})
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono text-zinc-300 tabular-nums">
                      {part.viewCount} / {part.wishlistCount}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(part)}
                          aria-label={`Edit ${part.name}`}
                          className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-zinc-200 hover:border-orange-500 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        {confirmDeleteId === part.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeletePart(part.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-red-600 px-2.5 py-1 font-semibold text-white hover:bg-red-500 cursor-pointer"
                            >
                              Konfirmasi Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-white/15 px-2 py-1 text-zinc-300 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(part.id)}
                            aria-label={`Hapus ${part.name}`}
                            className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-zinc-400 hover:border-red-500/60 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Workshop Quotes */}
      {activeTab === 'quotes' && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#14161B]">
          {quotes.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-400">
              Belum ada permintaan penawaran bengkel yang masuk.
            </div>
          ) : (
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#111318] text-zinc-400">
                  <th className="p-3.5 font-medium">Kode</th>
                  <th className="p-3.5 font-medium">Pelanggan &amp; WA</th>
                  <th className="p-3.5 font-medium">Part &amp; Kendaraan</th>
                  <th className="p-3.5 font-medium text-right">Estimasi Build</th>
                  <th className="p-3.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="p-3.5 font-mono font-semibold text-orange-400">{q.quoteCode}</td>
                    <td className="p-3.5">
                      <p className="font-medium text-zinc-100">{q.customerName}</p>
                      <p className="font-mono text-zinc-400">{q.whatsappNumber}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-medium text-zinc-100">{q.partName}</p>
                      <p className="text-zinc-400">{q.vehicleModel}</p>
                    </td>
                    <td className="p-3.5 text-right font-mono font-semibold text-zinc-100 tabular-nums">
                      {formatRupiah(q.estimatedTotal)}
                    </td>
                    <td className="p-3.5 text-amber-400 font-medium">{q.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: SQL Schema & Seed Data */}
      {activeTab === 'sql' && (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#14161B] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Struktur Database (schema.sql &amp; seed.sql)
              </h2>
              <p className="text-xs text-zinc-400">
                Database SQLite aktif dijalankan oleh server Express menggunakan file SQL berikut.
              </p>
            </div>
            {sqlBundle && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    `${sqlBundle.schemaSql}\n\n${sqlBundle.seedSql}`
                  );
                  setSqlCopied(true);
                  window.setTimeout(() => setSqlCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E25] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-orange-500 cursor-pointer"
              >
                {sqlCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{sqlCopied ? 'SQL Disalin' : 'Salin Semua SQL'}</span>
              </button>
            )}
          </div>

          <pre className="max-h-[420px] overflow-auto rounded-lg border border-white/10 bg-[#0C0D10] p-4 font-mono text-xs leading-relaxed text-zinc-300">
            {sqlBundle ? `${sqlBundle.schemaSql}\n\n${sqlBundle.seedSql}` : 'Memuat SQL...'}
          </pre>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-part-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-white/15 bg-[#14161B] p-6 shadow-2xl">
            <h2 id="admin-part-modal-title" className="font-display text-lg font-bold text-zinc-50">
              {editingPart ? `Edit Produk: ${editingPart.name}` : 'Tambah Produk Modifikasi Baru'}
            </h2>

            <form onSubmit={handleSavePart} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="part-name" className="mb-1 block font-medium text-zinc-300">
                    Nama Produk *
                  </label>
                  <input
                    id="part-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="part-brand" className="mb-1 block font-medium text-zinc-300">
                    Merek / Manufaktur *
                  </label>
                  <input
                    id="part-brand"
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="part-category" className="mb-1 block font-medium text-zinc-300">
                    Kategori
                  </label>
                  <select
                    id="part-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PartCategory)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-2.5 py-2 text-xs text-zinc-100"
                  >
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="part-vehicle-type" className="mb-1 block font-medium text-zinc-300">
                    Tipe
                  </label>
                  <select
                    id="part-vehicle-type"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-2.5 py-2 text-xs text-zinc-100"
                  >
                    <option value="Mobil">Mobil</option>
                    <option value="Motor">Motor</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="part-stock-status" className="mb-1 block font-medium text-zinc-300">
                    Status Stok
                  </label>
                  <select
                    id="part-stock-status"
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-2.5 py-2 text-xs text-zinc-100"
                  >
                    <option value="Ready Stock">Ready Stock</option>
                    <option value="Pre-Order">Pre-Order</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="part-stock-qty" className="mb-1 block font-medium text-zinc-300">
                    Jumlah Unit
                  </label>
                  <input
                    id="part-stock-qty"
                    type="number"
                    min={0}
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 font-mono text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="part-price" className="mb-1 block font-medium text-zinc-300">
                    Harga (Rp) *
                  </label>
                  <input
                    id="part-price"
                    type="number"
                    required
                    min={100000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 font-mono text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="part-install-diff" className="mb-1 block font-medium text-zinc-300">
                    Tingkat Pemasangan
                  </label>
                  <select
                    id="part-install-diff"
                    value={installDifficulty}
                    onChange={(e) => setInstallDifficulty(e.target.value as InstallDifficulty)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-2.5 py-2 text-xs text-zinc-100"
                  >
                    <option value="Plug & Play">Plug &amp; Play</option>
                    <option value="Custom Fitting">Custom Fitting</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="part-install-fee" className="mb-1 block font-medium text-zinc-300">
                    Biaya Pasang (Rp)
                  </label>
                  <input
                    id="part-install-fee"
                    type="number"
                    min={0}
                    value={installFee}
                    onChange={(e) => setInstallFee(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 font-mono text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="part-finishes" className="mb-1 block font-medium text-zinc-300">
                    Pilihan Finishing (pisahkan koma)
                  </label>
                  <input
                    id="part-finishes"
                    type="text"
                    value={finishesText}
                    onChange={(e) => setFinishesText(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="part-compat" className="mb-1 block font-medium text-zinc-300">
                    Kompatibilitas Kendaraan (pisahkan koma)
                  </label>
                  <input
                    id="part-compat"
                    type="text"
                    value={compatibilityText}
                    onChange={(e) => setCompatibilityText(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="part-material" className="mb-1 block font-medium text-zinc-300">
                    Material
                  </label>
                  <input
                    id="part-material"
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="part-weight" className="mb-1 block font-medium text-zinc-300">
                    Bobot (kg)
                  </label>
                  <input
                    id="part-weight"
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 font-mono text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="part-dimensions" className="mb-1 block font-medium text-zinc-300">
                    Dimensi
                  </label>
                  <input
                    id="part-dimensions"
                    type="text"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 font-mono text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="part-image-preset" className="mb-1 block font-medium text-zinc-300">
                    Foto Studio Produk
                  </label>
                  <select
                    id="part-image-preset"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-2.5 py-2 text-xs text-zinc-100"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.label} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="part-hpgain" className="mb-1 block font-medium text-zinc-300">
                    Dampak Performa
                  </label>
                  <input
                    id="part-hpgain"
                    type="text"
                    value={hpGain}
                    onChange={(e) => setHpGain(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="part-desc" className="mb-1 block font-medium text-zinc-300">
                  Deskripsi Produk
                </label>
                <textarea
                  id="part-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              {formError && (
                <p role="alert" className="font-medium text-red-400">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-white/15 px-4 py-2 font-medium text-zinc-300 hover:text-zinc-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingPart ? 'Simpan Perubahan' : 'Tambahkan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
