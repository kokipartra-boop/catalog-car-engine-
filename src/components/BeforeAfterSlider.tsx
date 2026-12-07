import { MoveHorizontal } from 'lucide-react';
import { useRef, useState } from 'react';
import type { PartItem } from '../types/catalog';

interface BeforeAfterSliderProps {
  part: PartItem;
}

export function BeforeAfterSlider({ part }: BeforeAfterSliderProps) {
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(5, Math.min(95, Math.round(raw))));
  };

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#101216]">
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          updateFromClientX(e.clientX);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        className="relative aspect-[16/10] w-full select-none overflow-hidden cursor-ew-resize touch-none"
      >
        {/* AFTER Layer (Full Custom Spec) */}
        <img
          src={part.imageUrl}
          alt={`${part.name} — Setelah modifikasi`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0D10]/85 via-transparent to-transparent" />

        {/* BEFORE Layer (OEM Stock Simulation via clip-path & monochrome factory tone) */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        >
          <img
            src={part.imageUrl}
            alt={`${part.name} — Kondisi standar OEM`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover grayscale contrast-75 brightness-75 blur-[0.5px]"
          />
          <div className="absolute inset-0 bg-zinc-950/45" />
          <div className="absolute left-4 top-4 rounded-md bg-zinc-950/85 px-3 py-1.5 border border-white/15">
            <span className="block text-[11px] font-medium text-zinc-400">BEFORE · OEM Standar</span>
            <span className="text-xs font-medium text-zinc-200">{part.beforeSpec}</span>
          </div>
        </div>

        {/* AFTER Label */}
        <div className="pointer-events-none absolute right-4 top-4 rounded-md bg-zinc-950/85 px-3 py-1.5 border border-orange-500/40 text-right">
          <span className="block text-[11px] font-medium text-orange-400">
            AFTER · Kurogarage Spec ({part.hpGain})
          </span>
          <span className="text-xs font-medium text-zinc-100">{part.afterSpec}</span>
        </div>

        {/* Vertical Divider Line & Handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-orange-500"
          style={{ left: `${splitPercent}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-orange-500 bg-[#0C0D10] text-orange-400 shadow-lg">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Accessible Slider Bar */}
      <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#14161B] px-4 py-3">
        <span className="text-xs text-zinc-400 whitespace-nowrap">OEM Standar</span>
        <input
          type="range"
          min={5}
          max={95}
          value={splitPercent}
          onChange={(e) => setSplitPercent(Number(e.target.value))}
          aria-label="Slider perbandingan Before dan After modifikasi"
          className="kuro-range w-full"
        />
        <span className="text-xs font-medium text-orange-400 whitespace-nowrap">Custom Spec</span>
      </div>
    </div>
  );
}
