import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { PartItem } from '../types/catalog';
import { formatRupiah } from '../utils/catalogLogic';

interface ComparisonViewProps {
  allParts: PartItem[];
  comparedParts: PartItem[];
  onBack: () => void;
  onRemoveCompare: (partId: number) => void;
  onAddCompare: (partId: number) => void;
  onSelectPart: (partId: number) => void;
}

export function ComparisonView({
  allParts,
  comparedParts,
  onBack,
  onRemoveCompare,
  onAddCompare,
  onSelectPart,
}: ComparisonViewProps) {
  const lowestPrice =
    comparedParts.length > 0 ? Math.min(...comparedParts.map((p) => p.price)) : 0;
  const lightestWeight =
    comparedParts.length > 0 ? Math.min(...comparedParts.map((p) => p.weightKg)) : 0;

  const availableToAdd = allParts.filter(
    (p) => !comparedParts.some((cp) => cp.id === p.id)
  );

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-orange-400 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Katalog</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
            Matriks Komparasi Spesifikasi
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Bandingkan hingga 3 produk modifikasi secara berdampingan untuk harga, material, dan
            kompatibilitas.
          </p>
        </div>

        {comparedParts.length < 3 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="quick-add-compare" className="text-xs text-zinc-400 whitespace-nowrap">
              Tambah Produk:
            </label>
            <select
              id="quick-add-compare"
              value=""
              onChange={(e) => {
                if (e.target.value) onAddCompare(Number(e.target.value));
              }}
              className="rounded-lg border border-white/15 bg-[#14161B] px-3 py-2 text-xs text-zinc-100 focus:border-orange-500 focus:outline-none"
            >
              <option value="">Pilih produk ({3 - comparedParts.length} slot tersisa)</option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatRupiah(p.price)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {comparedParts.length < 2 ? (
        <div className="rounded-xl border border-white/10 bg-[#14161B] p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Pilih Minimal 2 Produk untuk Dibandingkan
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Saat ini Anda baru memilih {comparedParts.length} produk. Centang tombol
            &ldquo;Bandingkan&rdquo; pada kartu produk di katalog atau pilih cepat di bawah ini.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {availableToAdd.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onAddCompare(p.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E25] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-orange-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-orange-400" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="mt-6 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer"
          >
            Kembali Pilih di Katalog
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#14161B]">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#111318]">
                <th className="w-52 p-5 align-top text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Parameter
                </th>
                {comparedParts.map((part) => (
                  <th key={part.id} className="p-5 align-top">
                    <div className="space-y-3">
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-zinc-900 border border-white/10">
                        <img
                          src={part.imageUrl}
                          alt={part.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-normal text-zinc-400">
                          {part.brand} · {part.category}
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectPart(part.id)}
                          className="mt-1 text-left font-display text-base font-semibold text-zinc-100 hover:text-orange-400 cursor-pointer"
                        >
                          {part.name}
                        </button>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectPart(part.id)}
                          className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer"
                        >
                          Buka 360° &amp; Hitung
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCompare(part.id)}
                          aria-label={`Hapus ${part.name} dari komparasi`}
                          className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/50 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Harga Produk</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 font-mono font-semibold text-zinc-100 tabular-nums">
                    <span>{formatRupiah(p.price)}</span>
                    {p.price === lowestPrice && (
                      <span className="ml-2 text-xs font-sans font-medium text-emerald-400">
                        (Terhemat)
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Ketersediaan</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 text-xs font-medium">
                    <span
                      className={
                        p.stockStatus === 'Ready Stock' ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      {p.stockStatus} {p.stockStatus === 'Ready Stock' ? `(${p.stockQty} unit)` : ''}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Material</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 text-xs text-zinc-200">
                    {p.material}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Bobot</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 font-mono text-xs text-zinc-200 tabular-nums">
                    {p.weightKg.toFixed(1)} kg
                    {p.weightKg === lightestWeight && (
                      <span className="ml-2 font-sans font-medium text-emerald-400">
                        (Teringan)
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Dimensi</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 font-mono text-xs text-zinc-200 tabular-nums">
                    {p.dimensions}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Tingkat Pemasangan</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 text-xs text-zinc-200">
                    <span className="font-medium text-orange-400">{p.installDifficulty}</span>
                    <span className="block font-mono text-zinc-400 tabular-nums">
                      Jasa: {formatRupiah(p.installFee)}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Dampak Performa</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 font-mono text-xs text-zinc-200 tabular-nums">
                    {p.hpGain}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Pilihan Finishing</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 text-xs text-zinc-200">
                    {p.finishes.join(' · ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-xs font-medium text-zinc-400">Kompatibilitas Kendaraan</td>
                {comparedParts.map((p) => (
                  <td key={p.id} className="p-4 text-xs text-zinc-200">
                    {p.compatibility.join(', ')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
