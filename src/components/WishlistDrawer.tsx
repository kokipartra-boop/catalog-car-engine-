import { ArrowRight, Trash2, X } from 'lucide-react';
import type { PartItem } from '../types/catalog';
import { formatRupiah } from '../utils/catalogLogic';

interface WishlistDrawerProps {
  open: boolean;
  items: PartItem[];
  onClose: () => void;
  onSelectPart: (partId: number) => void;
  onRemoveWishlist: (partId: number) => void;
}

export function WishlistDrawer({
  open,
  items,
  onClose,
  onSelectPart,
  onRemoveWishlist,
}: WishlistDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, p) => sum + p.price, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#14161B] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="wishlist-drawer-title" className="font-display text-lg font-bold text-zinc-100">
            Wishlist Modifikasi ({items.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel wishlist"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-zinc-200">Wishlist Anda masih kosong</p>
              <p className="mt-1 text-xs text-zinc-400">
                Simpan part favorit dari katalog untuk merencanakan paket modifikasi kendaraan Anda.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex gap-3.5 rounded-xl border border-white/10 bg-[#1B1E25] p-3"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-zinc-400">{item.category}</p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPart(item.id);
                        }}
                        className="mt-0.5 text-left text-xs font-semibold text-zinc-100 hover:text-orange-400 line-clamp-1 cursor-pointer"
                      >
                        {item.name}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-xs font-semibold text-orange-400 tabular-nums">
                        {formatRupiah(item.price)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectPart(item.id);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-200 hover:text-orange-400 cursor-pointer"
                        >
                          <span>Konfigurasi</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(item.id)}
                          aria-label={`Hapus ${item.name} dari wishlist`}
                          className="rounded p-1 text-zinc-400 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#101216] p-6 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-zinc-400">Total Nilai Part Tersimpan</span>
              <span className="font-mono text-base font-bold text-zinc-50 tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (items[0]) onSelectPart(items[0].id);
              }}
              className="w-full rounded-lg bg-orange-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 cursor-pointer"
            >
              Lanjut Konfigurasi Item Pertama
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
