import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Heart,
  MessageCircle,
  Scale,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ConfiguratorState, PartItem, QuoteRequest } from '../types/catalog';
import {
  BODY_COLOR_OPTIONS,
  FINISH_PRICE_DELTAS,
  MOD_ADDONS,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  calculateBuildEstimate,
  formatRupiah,
} from '../utils/catalogLogic';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { Turntable360Viewer } from './Turntable360Viewer';

interface ProductDetailViewProps {
  part: PartItem;
  isCompared: boolean;
  isWishlisted: boolean;
  onBack: () => void;
  onToggleCompare: (partId: number) => void;
  onToggleWishlist: (partId: number) => void;
  onSubmitQuote: (quote: QuoteRequest) => Promise<QuoteRequest>;
}

type MediaTab = 'gallery' | '360' | 'before-after';

export function ProductDetailView({
  part,
  isCompared,
  isWishlisted,
  onBack,
  onToggleCompare,
  onToggleWishlist,
  onSubmitQuote,
}: ProductDetailViewProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<MediaTab>('360');
  const [zoomActive, setZoomActive] = useState<boolean>(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const [config, setConfig] = useState<ConfiguratorState>({
    bodyColorId: BODY_COLOR_OPTIONS[0].id,
    finish: part.finishes[0] ?? 'Matte Black',
    selectedAddonIds: [],
    includeWorkshopInstall: true,
  });

  // Modals state for WhatsApp & Workshop Quote
  const [showWaModal, setShowWaModal] = useState<boolean>(false);
  const [waCopied, setWaCopied] = useState<boolean>(false);
  const [showQuoteModal, setShowQuoteModal] = useState<boolean>(false);

  // Workshop Quote Form State
  const [customerName, setCustomerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState(part.compatibility[0] ?? '');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submittedQuote, setSubmittedQuote] = useState<QuoteRequest | null>(null);

  const selectedBodyColor = useMemo(
    () => BODY_COLOR_OPTIONS.find((c) => c.id === config.bodyColorId) ?? BODY_COLOR_OPTIONS[0],
    [config.bodyColorId]
  );

  const breakdown = useMemo(() => calculateBuildEstimate(part, config), [part, config]);
  const whatsappMessage = useMemo(
    () => buildWhatsAppMessage(part, config, breakdown),
    [part, config, breakdown]
  );
  const whatsappUrl = useMemo(() => buildWhatsAppUrl(whatsappMessage), [whatsappMessage]);

  const toggleAddon = (addonId: string) => {
    setConfig((prev) => ({
      ...prev,
      selectedAddonIds: prev.selectedAddonIds.includes(addonId)
        ? prev.selectedAddonIds.filter((id) => id !== addonId)
        : [...prev.selectedAddonIds, addonId],
    }));
  };

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setWaCopied(true);
      window.setTimeout(() => setWaCopied(false), 2000);
    } catch {
      setWaCopied(false);
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);
    if (!customerName.trim() || !whatsappNumber.trim() || !vehicleModel.trim()) {
      setQuoteError('Mohon lengkapi nama, nomor WhatsApp, dan tipe kendaraan Anda.');
      return;
    }

    setQuoteSubmitting(true);
    try {
      const created = await onSubmitQuote({
        partId: part.id,
        partName: part.name,
        customerName: customerName.trim(),
        whatsappNumber: whatsappNumber.trim(),
        vehicleModel: vehicleModel.trim(),
        selectedConfig: config,
        estimatedTotal: breakdown.totalEstimate,
        notes: quoteNotes.trim(),
      });
      setSubmittedQuote(created);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Gagal mengirim penawaran.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Breadcrumb Back Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-orange-400 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Katalog</span>
        </button>
        <div className="text-xs text-zinc-400">
          {part.vehicleType} · {part.category} · {part.brand}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Column: Gallery, 360 Preview, Before-After & Specs Table */}
        <div className="space-y-8 lg:col-span-7">
          {/* Media Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Mode pratinjau produk"
              className="inline-flex rounded-lg border border-white/10 bg-[#14161B] p-1"
            >
              {(
                [
                  { id: '360', label: '360° Preview' },
                  { id: 'gallery', label: 'Galeri & Zoom' },
                  { id: 'before-after', label: 'Before–After' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={activeMediaTab === tab.id}
                  onClick={() => setActiveMediaTab(tab.id)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeMediaTab === tab.id
                      ? 'bg-orange-500 text-zinc-950 font-semibold'
                      : 'text-zinc-300 hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeMediaTab === 'gallery' && (
              <button
                type="button"
                onClick={() => setZoomActive((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14161B] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-orange-500/50 cursor-pointer"
              >
                {zoomActive ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                <span>{zoomActive ? 'Matikan Zoom (1x)' : 'Aktifkan Zoom (2x)'}</span>
              </button>
            )}
          </div>

          {/* Active Media Viewport */}
          {activeMediaTab === '360' && (
            <Turntable360Viewer
              part={part}
              bodyColor={selectedBodyColor}
              selectedFinish={config.finish}
            />
          )}

          {activeMediaTab === 'gallery' && (
            <div
              onMouseMove={(e) => {
                if (!zoomActive) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomOrigin({ x, y });
              }}
              className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#101216] ${
                zoomActive ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              onClick={() => setZoomActive((prev) => !prev)}
            >
              <img
                src={part.imageUrl}
                alt={part.name}
                referrerPolicy="no-referrer"
                style={
                  zoomActive
                    ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(2)' }
                    : undefined
                }
                className="h-full w-full object-cover transition-transform duration-150"
              />
            </div>
          )}

          {activeMediaTab === 'before-after' && <BeforeAfterSlider part={part} />}

          {/* Technical Specification Table */}
          <section className="rounded-xl border border-white/10 bg-[#14161B] p-6">
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              Spesifikasi Teknis &amp; Pemasangan
            </h2>
            <dl className="mt-4 divide-y divide-white/10 text-sm">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Material Utama</dt>
                <dd className="font-medium text-zinc-100 sm:col-span-2">{part.material}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Bobot Total</dt>
                <dd className="font-mono font-medium text-zinc-100 tabular-nums sm:col-span-2">
                  {part.weightKg.toFixed(1)} kg
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Dimensi Paket</dt>
                <dd className="font-mono font-medium text-zinc-100 tabular-nums sm:col-span-2">
                  {part.dimensions}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Tingkat Pemasangan</dt>
                <dd className="font-medium text-orange-400 sm:col-span-2">
                  {part.installDifficulty} · Estimasi Jasa {formatRupiah(part.installFee)}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Dampak Performa</dt>
                <dd className="font-mono font-medium text-zinc-100 tabular-nums sm:col-span-2">
                  {part.hpGain}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                <dt className="text-zinc-400">Kompatibilitas Model</dt>
                <dd className="font-medium text-zinc-100 sm:col-span-2">
                  {part.compatibility.join(', ')}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Column: Contiguous Visual Configurator & Purchase CTAs */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-6 rounded-xl border border-white/10 bg-[#14161B] p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  {part.brand} · {part.category}
                </span>
                <span
                  className={`font-medium ${
                    part.stockStatus === 'Ready Stock' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {part.stockStatus}
                  {part.stockStatus === 'Ready Stock' ? ` (${part.stockQty} unit)` : ''}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-zinc-50 leading-tight">
                {part.name}
              </h1>
              <p className="mt-2 font-mono text-xl font-semibold text-orange-400 tabular-nums">
                {formatRupiah(part.price)}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{part.description}</p>
            </div>

            <hr className="border-white/10" />

            {/* Visual Configurator: Body Color */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-200">1. Simulasi Warna Bodi</span>
                <span className="text-zinc-400">{selectedBodyColor.name}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {BODY_COLOR_OPTIONS.map((color) => {
                  const active = config.bodyColorId === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, bodyColorId: color.id }))}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-orange-500 bg-orange-500/15 text-zinc-100'
                          : 'border-white/10 bg-[#1B1E25] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="truncate font-medium">{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Configurator: Finish */}
            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-zinc-200">
                2. Pilihan Finishing Part
              </span>
              <div className="flex flex-wrap gap-2">
                {part.finishes.map((fin) => {
                  const active = config.finish === fin;
                  const delta = FINISH_PRICE_DELTAS[fin] ?? 0;
                  return (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, finish: fin }))}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                          : 'border-white/10 bg-[#1B1E25] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {fin} {delta > 0 ? `(+${formatRupiah(delta)})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Configurator: Add-ons & Installation */}
            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-zinc-200">
                3. Paket Tambahan &amp; Instalasi Bengkel
              </span>
              <div className="space-y-2">
                {MOD_ADDONS.map((addon) => {
                  const checked = config.selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-orange-500/60 bg-orange-500/10'
                          : 'border-white/10 bg-[#1B1E25] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-0.5 h-4 w-4 rounded accent-orange-500 cursor-pointer"
                        />
                        <div>
                          <span className="block font-medium text-zinc-100">{addon.name}</span>
                          <span className="mt-0.5 block text-zinc-400">{addon.description}</span>
                        </div>
                      </div>
                      <span className="font-mono text-zinc-200 tabular-nums shrink-0">
                        +{formatRupiah(addon.price)}
                      </span>
                    </label>
                  );
                })}

                <label className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1B1E25] p-3 text-xs cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={config.includeWorkshopInstall}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          includeWorkshopInstall: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-orange-500 cursor-pointer"
                    />
                    <span className="font-medium text-zinc-100">
                      Pemasangan Bengkel ({part.installDifficulty})
                    </span>
                  </div>
                  <span className="font-mono text-zinc-200 tabular-nums shrink-0">
                    +{formatRupiah(part.installFee)}
                  </span>
                </label>
              </div>
            </div>

            {/* Real-Time Cost Calculator */}
            <div className="rounded-lg border border-white/10 bg-[#0C0D10] p-4 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Harga Dasar Part</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {formatRupiah(breakdown.basePrice)}
                </span>
              </div>
              {breakdown.bodyColorCost > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Wrap / Cat Warna Bodi</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    +{formatRupiah(breakdown.bodyColorCost)}
                  </span>
                </div>
              )}
              {breakdown.finishCost > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Finishing ({config.finish})</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    +{formatRupiah(breakdown.finishCost)}
                  </span>
                </div>
              )}
              {breakdown.addonsCost > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Paket Tambahan</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    +{formatRupiah(breakdown.addonsCost)}
                  </span>
                </div>
              )}
              {breakdown.installCost > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Jasa Pasang Bengkel</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    +{formatRupiah(breakdown.installCost)}
                  </span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-white/10 pt-2.5">
                <span className="text-sm font-semibold text-zinc-100">Estimasi Total Build</span>
                <span
                  data-testid="total-estimate-price"
                  className="font-mono text-lg font-bold text-orange-400 tabular-nums"
                >
                  {formatRupiah(breakdown.totalEstimate)}
                </span>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowWaModal(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Konsultasi &amp; Pesan via WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSubmittedQuote(null);
                  setQuoteError(null);
                  setShowQuoteModal(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1B1E25] px-5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-orange-500/60 cursor-pointer"
              >
                <Wrench className="h-4 w-4" />
                <span>Minta Penawaran Bengkel</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(part.id)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                      : 'border-white/15 bg-[#1B1E25] text-zinc-200 hover:border-white/30'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-orange-400' : ''}`} />
                  <span>{isWishlisted ? 'Tersimpan di Wishlist' : 'Simpan ke Wishlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleCompare(part.id)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    isCompared
                      ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                      : 'border-white/15 bg-[#1B1E25] text-zinc-200 hover:border-white/30'
                  }`}
                >
                  <Scale className="h-4 w-4" />
                  <span>{isCompared ? 'Dalam Komparasi' : 'Tambah Komparasi'}</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* WhatsApp Pre-filled Order Modal */}
      {showWaModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#14161B] p-6 shadow-2xl">
            <h2 id="wa-modal-title" className="font-display text-lg font-bold text-zinc-100">
              Pesan &amp; Konsultasi via WhatsApp
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Pesan otomatis terisi dengan spesifikasi konfigurasi dan estimasi harga Anda.
            </p>

            <pre className="mt-4 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-[#0C0D10] p-4 font-sans text-xs leading-relaxed text-zinc-200">
              {whatsappMessage}
            </pre>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowWaModal(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleCopyWa}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E25] px-4 py-2 text-xs font-medium text-zinc-100 hover:border-white/30 cursor-pointer"
              >
                {waCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{waCopied ? 'Teks Disalin' : 'Salin Pesan'}</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
              >
                <span>Buka WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Workshop Quote Request Modal */}
      {showQuoteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#14161B] p-6 shadow-2xl">
            <h2 id="quote-modal-title" className="font-display text-lg font-bold text-zinc-100">
              Minta Penawaran Resmi Bengkel
            </h2>

            {submittedQuote ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                  <p className="font-semibold">
                    Permintaan Penawaran #{submittedQuote.quoteCode} Terkirim
                  </p>
                  <p className="mt-1 text-xs text-emerald-300/90">
                    Tim mekanik kami akan menghubungi {submittedQuote.whatsappNumber} untuk jadwal
                    pemasangan {submittedQuote.partName} pada {submittedQuote.vehicleModel}.
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(false)}
                    className="rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer"
                  >
                    Selesai
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="mt-4 space-y-4">
                <div className="rounded-lg border border-white/10 bg-[#0C0D10] px-3.5 py-2.5 text-xs text-zinc-300 flex items-center justify-between">
                  <span className="truncate">{part.name}</span>
                  <span className="font-mono font-semibold text-orange-400 tabular-nums shrink-0">
                    {formatRupiah(breakdown.totalEstimate)}
                  </span>
                </div>

                <div>
                  <label htmlFor="quote-name" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Nama Lengkap
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Dimas Pratama"
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-wa" className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="quote-wa"
                      type="tel"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="quote-vehicle" className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Model &amp; Tahun Kendaraan
                    </label>
                    <input
                      id="quote-vehicle"
                      type="text"
                      required
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="Honda Civic Type R 2024"
                      className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quote-notes" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Catatan Tambahan (Opsional)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={2}
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    placeholder="Preferensi jadwal bengkel atau permintaan fitting khusus..."
                    className="w-full rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                {quoteError && (
                  <p role="alert" className="text-xs font-medium text-red-400">
                    {quoteError}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(false)}
                    className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={quoteSubmitting}
                    className="rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                  >
                    {quoteSubmitting ? 'Mengirim...' : 'Kirim Permintaan Penawaran'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
