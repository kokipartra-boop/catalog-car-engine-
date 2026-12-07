import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BodyColorOption, PartItem } from '../types/catalog';
import { angleToFrameIndex, getAngleLabel, normalizeAngle } from '../utils/catalogLogic';

interface Turntable360ViewerProps {
  part: PartItem;
  bodyColor: BodyColorOption;
  selectedFinish: string;
}

interface Pt3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPt {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

interface FaceDef {
  pts: ProjectedPt[];
  fill: string;
  stroke?: string;
  depth: number;
}

const ANGLE_PRESETS = [
  { label: '0° Depan', angle: 0 },
  { label: '45°', angle: 45 },
  { label: '90° Samping', angle: 90 },
  { label: '135°', angle: 135 },
  { label: '180° Belakang', angle: 180 },
  { label: '270° Kiri', angle: 270 },
];

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function Turntable360Viewer({
  part,
  bodyColor,
  selectedFinish,
}: Turntable360ViewerProps) {
  const [angle, setAngle] = useState<number>(35);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [dragging, setDragging] = useState<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartAngleRef = useRef<number>(35);

  useEffect(() => {
    if (!autoRotate) return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      setAngle((prev) => normalizeAngle(prev + dt * 42));
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [autoRotate]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setAutoRotate(false);
    setDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const deltaX = e.clientX - dragStartXRef.current;
    setAngle(normalizeAngle(dragStartAngleRef.current + deltaX * 0.65));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const rad = (angle * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);

  const cx = 360;
  const groundY = 248;

  const project = (pt: Pt3): ProjectedPt => {
    const rx = pt.x * cosA - pt.z * sinA;
    const rz = pt.x * sinA + pt.z * cosA;
    const perspective = 1 / (1 + rz * 0.00075);
    const screenX = cx + rx * perspective;
    const screenY = groundY - pt.y * perspective + rz * 0.11 * perspective;
    return { x: screenX, y: screenY, depth: rz, scale: perspective };
  };

  const isMoto = part.vehicleType === 'Motor';
  const finishAccent =
    selectedFinish === 'Carbon'
      ? '#3F3F46'
      : selectedFinish === 'Chrome'
        ? '#E4E4E7'
        : selectedFinish === 'Bronze Satin'
          ? '#D97706'
          : selectedFinish === 'Titanium Burnt'
            ? '#38BDF8'
            : '#F97316';

  const frameNumber = angleToFrameIndex(angle, 36);
  const orientationLabel = getAngleLabel(angle);

  const renderVehicle3D = () => {
    if (isMoto) {
      const frontWheel = project({ x: 0, y: 28, z: 96 });
      const rearWheel = project({ x: 0, y: 28, z: -96 });
      const swingarmPivot = project({ x: 0, y: 32, z: -18 });
      const belly = project({ x: 0, y: 22, z: 18 });
      const noseLow = project({ x: 0, y: 48, z: 112 });
      const noseHigh = project({ x: 0, y: 82, z: 76 });
      const tankTop = project({ x: 0, y: 86, z: 18 });
      const seatDip = project({ x: 0, y: 68, z: -34 });
      const tailTip = project({ x: 0, y: 84, z: -102 });
      const exhaustTip = project({ x: 16, y: 36, z: -88 });

      const wheelRx = Math.max(10, Math.abs(cosA) * 28 + 10);
      const wheelRy = 28;

      return (
        <g>
          <ellipse
            cx={cx}
            cy={groundY + 6}
            rx={150 - Math.abs(cosA) * 55}
            ry={20}
            fill="rgba(0,0,0,0.75)"
          />

          {[rearWheel, frontWheel].map((w, idx) => (
            <g key={idx}>
              <ellipse
                cx={w.x}
                cy={w.y}
                rx={wheelRx * w.scale}
                ry={wheelRy * w.scale}
                fill="#0D0E12"
                stroke="#27272A"
                strokeWidth="5"
              />
              <ellipse
                cx={w.x}
                cy={w.y}
                rx={wheelRx * 0.62 * w.scale}
                ry={wheelRy * 0.62 * w.scale}
                fill="none"
                stroke={part.category === 'Velg & Ban' ? finishAccent : '#71717A'}
                strokeWidth="2.5"
              />
            </g>
          ))}

          <polygon
            points={`${swingarmPivot.x},${swingarmPivot.y} ${belly.x},${belly.y} ${noseLow.x},${noseLow.y} ${noseHigh.x},${noseHigh.y} ${tankTop.x},${tankTop.y} ${seatDip.x},${seatDip.y} ${tailTip.x},${tailTip.y}`}
            fill={bodyColor.hex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Windscreen & Saddle */}
          <line
            x1={noseHigh.x}
            y1={noseHigh.y}
            x2={tankTop.x}
            y2={tankTop.y - 8}
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="3"
          />
          <line
            x1={seatDip.x}
            y1={seatDip.y}
            x2={tailTip.x}
            y2={tailTip.y}
            stroke="#09090B"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {part.category === 'Exhaust System' && (
            <g>
              <line
                x1={belly.x}
                y1={belly.y}
                x2={exhaustTip.x}
                y2={exhaustTip.y}
                stroke={finishAccent}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <circle cx={exhaustTip.x} cy={exhaustTip.y} r="5" fill="#F97316" />
            </g>
          )}
          {part.category === 'Lighting' && (
            <circle cx={noseLow.x} cy={noseLow.y - 6} r="6.5" fill="#F59E0B" />
          )}
        </g>
      );
    }

    // Sports Coupe Grounded Geometry (y=0 is ground, wheels centered at y=24)
    const halfW = 74;
    const halfL = 165;
    const sillY = 14;
    const beltY = 48;
    const roofY = 78;

    const flLow = project({ x: -halfW, y: sillY, z: halfL });
    const frLow = project({ x: halfW, y: sillY, z: halfL });
    const rlLow = project({ x: -halfW, y: sillY, z: -halfL });
    const rrLow = project({ x: halfW, y: sillY, z: -halfL });

    const hoodFL = project({ x: -halfW * 0.94, y: 38, z: halfL * 0.96 });
    const hoodFR = project({ x: halfW * 0.94, y: 38, z: halfL * 0.96 });
    const cowlL = project({ x: -halfW * 0.92, y: beltY, z: 54 });
    const cowlR = project({ x: halfW * 0.92, y: beltY, z: 54 });

    const roofFL = project({ x: -halfW * 0.68, y: roofY, z: 20 });
    const roofFR = project({ x: halfW * 0.68, y: roofY, z: 20 });
    const roofRL = project({ x: -halfW * 0.68, y: roofY - 4, z: -58 });
    const roofRR = project({ x: halfW * 0.68, y: roofY - 4, z: -58 });

    const deckL = project({ x: -halfW * 0.94, y: beltY + 3, z: -halfL * 0.95 });
    const deckR = project({ x: halfW * 0.94, y: beltY + 3, z: -halfL * 0.95 });

    const avgDepth = (pts: ProjectedPt[]) =>
      pts.reduce((sum, p) => sum + p.depth, 0) / pts.length;

    const faces: FaceDef[] = [
      // Left side body
      {
        pts: [flLow, rlLow, deckL, cowlL, hoodFL],
        fill: shadeHex(bodyColor.hex, 0.85),
        stroke: 'rgba(255,255,255,0.16)',
        depth: avgDepth([flLow, rlLow, deckL, hoodFL]),
      },
      // Right side body
      {
        pts: [frLow, rrLow, deckR, cowlR, hoodFR],
        fill: shadeHex(bodyColor.hex, 0.95),
        stroke: 'rgba(255,255,255,0.16)',
        depth: avgDepth([frLow, rrLow, deckR, hoodFR]),
      },
      // Left cabin glass
      {
        pts: [cowlL, deckL, roofRL, roofFL],
        fill: '#12151C',
        stroke: 'rgba(255,255,255,0.2)',
        depth: avgDepth([cowlL, deckL, roofRL, roofFL]),
      },
      // Right cabin glass
      {
        pts: [cowlR, deckR, roofRR, roofFR],
        fill: '#161922',
        stroke: 'rgba(255,255,255,0.2)',
        depth: avgDepth([cowlR, deckR, roofRR, roofFR]),
      },
      // Hood
      {
        pts: [hoodFL, hoodFR, cowlR, cowlL],
        fill: shadeHex(bodyColor.hex, 1.15),
        stroke: 'rgba(255,255,255,0.22)',
        depth: avgDepth([hoodFL, hoodFR, cowlR, cowlL]),
      },
      // Windshield
      {
        pts: [cowlL, cowlR, roofFR, roofFL],
        fill: '#181C26',
        stroke: 'rgba(255,255,255,0.25)',
        depth: avgDepth([cowlL, cowlR, roofFR, roofFL]),
      },
      // Roof
      {
        pts: [roofFL, roofFR, roofRR, roofRL],
        fill: shadeHex(bodyColor.hex, 1.05),
        stroke: 'rgba(255,255,255,0.22)',
        depth: avgDepth([roofFL, roofFR, roofRR, roofRL]),
      },
      // Rear glass / fastback deck
      {
        pts: [roofRL, roofRR, deckR, deckL],
        fill: '#141720',
        stroke: 'rgba(255,255,255,0.2)',
        depth: avgDepth([roofRL, roofRR, deckR, deckL]),
      },
      // Front bumper fascia
      {
        pts: [flLow, frLow, hoodFR, hoodFL],
        fill: shadeHex(bodyColor.hex, 1.0),
        stroke: 'rgba(255,255,255,0.2)',
        depth: avgDepth([flLow, frLow, hoodFR, hoodFL]),
      },
      // Rear bumper fascia
      {
        pts: [rlLow, rrLow, deckR, deckL],
        fill: shadeHex(bodyColor.hex, 0.8),
        stroke: 'rgba(255,255,255,0.2)',
        depth: avgDepth([rlLow, rrLow, deckR, deckL]),
      },
    ].sort((a, b) => b.depth - a.depth);

    const wheels = [
      { pt: project({ x: -halfW - 1, y: 24, z: 102 }), isFront: true },
      { pt: project({ x: halfW + 1, y: 24, z: 102 }), isFront: true },
      { pt: project({ x: -halfW - 1, y: 24, z: -102 }), isFront: false },
      { pt: project({ x: halfW + 1, y: 24, z: -102 }), isFront: false },
    ].sort((a, b) => b.pt.depth - a.pt.depth);

    const wheelRx = Math.max(8, Math.abs(cosA) * 23 + 8);
    const wheelRy = 23;

    const frontDepth = avgDepth([flLow, frLow]);
    const rearDepth = avgDepth([rlLow, rrLow]);

    const headL = project({ x: -50, y: 31, z: halfL + 1 });
    const headR = project({ x: 50, y: 31, z: halfL + 1 });
    const tailL1 = project({ x: -58, y: 42, z: -halfL - 1 });
    const tailL2 = project({ x: -24, y: 42, z: -halfL - 1 });
    const tailR1 = project({ x: 24, y: 42, z: -halfL - 1 });
    const tailR2 = project({ x: 58, y: 42, z: -halfL - 1 });
    const exhL = project({ x: -34, y: 16, z: -halfL - 3 });
    const exhR = project({ x: 34, y: 16, z: -halfL - 3 });

    const wingBaseL = project({ x: -34, y: beltY + 3, z: -halfL * 0.9 });
    const wingBaseR = project({ x: 34, y: beltY + 3, z: -halfL * 0.9 });
    const wingTopL = project({ x: -68, y: beltY + 22, z: -halfL * 0.96 });
    const wingTopR = project({ x: 68, y: beltY + 22, z: -halfL * 0.96 });

    return (
      <g>
        {/* Ground shadow */}
        <ellipse
          cx={cx}
          cy={groundY + 8}
          rx={185 - Math.abs(sinA) * 65}
          ry={30}
          fill="rgba(0,0,0,0.75)"
        />

        {/* Far Wheels */}
        {wheels.slice(0, 2).map((w, idx) => (
          <ellipse
            key={`far-w-${idx}`}
            cx={w.pt.x}
            cy={w.pt.y}
            rx={wheelRx * w.pt.scale}
            ry={wheelRy * w.pt.scale}
            fill="#0A0B0E"
            stroke="#27272A"
            strokeWidth="3"
          />
        ))}

        {/* Painter-sorted 3D Body Faces */}
        {faces.map((face, idx) => (
          <polygon
            key={idx}
            points={face.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            fill={face.fill}
            stroke={face.stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        ))}

        {/* Front Lights (visible when front faces camera) */}
        {frontDepth < 30 && (
          <g>
            <ellipse
              cx={headL.x}
              cy={headL.y}
              rx={11 * headL.scale}
              ry={3.5 * headL.scale}
              fill={part.category === 'Lighting' ? '#F59E0B' : '#E4E4E7'}
            />
            <ellipse
              cx={headR.x}
              cy={headR.y}
              rx={11 * headR.scale}
              ry={3.5 * headR.scale}
              fill={part.category === 'Lighting' ? '#F59E0B' : '#E4E4E7'}
            />
          </g>
        )}

        {/* Rear Lights & Exhaust (visible when rear faces camera) */}
        {rearDepth < 35 && (
          <g>
            <line
              x1={tailL1.x}
              y1={tailL1.y}
              x2={tailL2.x}
              y2={tailL2.y}
              stroke="#EF4444"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1={tailR1.x}
              y1={tailR1.y}
              x2={tailR2.x}
              y2={tailR2.y}
              stroke="#EF4444"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle
              cx={exhL.x}
              cy={exhL.y}
              r={part.category === 'Exhaust System' ? 6.5 : 4.5}
              fill="#09090B"
              stroke={part.category === 'Exhaust System' ? finishAccent : '#71717A'}
              strokeWidth="2.5"
            />
            <circle
              cx={exhR.x}
              cy={exhR.y}
              r={part.category === 'Exhaust System' ? 6.5 : 4.5}
              fill="#09090B"
              stroke={part.category === 'Exhaust System' ? finishAccent : '#71717A'}
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* Swan-Neck GT Wing */}
        {(part.category === 'Body & Paint' || part.category === 'Exhaust System') && (
          <g>
            <line
              x1={wingBaseL.x}
              y1={wingBaseL.y}
              x2={(wingBaseL.x + wingTopL.x) / 2}
              y2={wingTopL.y}
              stroke="#27272A"
              strokeWidth="3"
            />
            <line
              x1={wingBaseR.x}
              y1={wingBaseR.y}
              x2={(wingBaseR.x + wingTopR.x) / 2}
              y2={wingTopR.y}
              stroke="#27272A"
              strokeWidth="3"
            />
            <line
              x1={wingTopL.x}
              y1={wingTopL.y}
              x2={wingTopR.x}
              y2={wingTopR.y}
              stroke={part.category === 'Body & Paint' ? '#F97316' : '#3F3F46'}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Near Wheels */}
        {wheels.slice(2).map((w, idx) => (
          <g key={`near-w-${idx}`}>
            <ellipse
              cx={w.pt.x}
              cy={w.pt.y}
              rx={wheelRx * w.pt.scale}
              ry={wheelRy * w.pt.scale}
              fill="#111318"
              stroke="#27272A"
              strokeWidth="4"
            />
            <ellipse
              cx={w.pt.x}
              cy={w.pt.y}
              rx={wheelRx * 0.62 * w.pt.scale}
              ry={wheelRy * 0.62 * w.pt.scale}
              fill="none"
              stroke={
                part.category === 'Velg & Ban' || part.category === 'Suspension'
                  ? finishAccent
                  : '#71717A'
              }
              strokeWidth="2.5"
            />
            <circle
              cx={w.pt.x + 2 * w.pt.scale}
              cy={w.pt.y}
              r={4.2 * w.pt.scale}
              fill="#F97316"
            />
          </g>
        ))}
      </g>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#101216]">
      {/* Viewport Canvas */}
      <div
        data-testid="turntable-viewport"
        data-angle={Math.round(angle)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative aspect-[16/10] w-full select-none touch-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          viewBox="0 0 720 340"
          className="h-full w-full"
          role="img"
          aria-label={`Pratinjau 360 derajat ${part.name} pada sudut ${Math.round(angle)} derajat`}
        >
          <defs>
            <radialGradient id="studioFloorGlow" cx="50%" cy="72%" r="50%">
              <stop offset="0%" stopColor="rgba(249,115,22,0.16)" />
              <stop offset="65%" stopColor="rgba(255,255,255,0.03)" />
              <stop offset="100%" stopColor="rgba(12,13,16,0)" />
            </radialGradient>
          </defs>

          <rect width="720" height="340" fill="#0E1014" />
          <ellipse cx="360" cy="252" rx="280" ry="62" fill="url(#studioFloorGlow)" />

          {/* Turntable Calibration Ring */}
          <ellipse
            cx="360"
            cy="252"
            rx="255"
            ry="50"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <ellipse
            cx="360"
            cy="252"
            rx="225"
            ry="40"
            fill="none"
            stroke="rgba(249,115,22,0.35)"
            strokeWidth="1"
          />

          {renderVehicle3D()}
        </svg>

        {/* Corner Readout */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1">
          <span className="font-mono text-xs font-medium text-orange-400 tabular-nums">
            {Math.round(angle)}° · {orientationLabel}
          </span>
          <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
            Frame {frameNumber} / 36 · Geser layar atau gunakan slider
          </span>
        </div>

        <div className="pointer-events-none absolute right-4 top-4 text-right">
          <span className="block text-[11px] text-zinc-400">Simulasi Bodi &amp; Finish</span>
          <span className="text-xs font-medium text-zinc-200">
            {bodyColor.name} · {selectedFinish}
          </span>
        </div>
      </div>

      {/* Interactive Controls Bar */}
      <div className="space-y-3 border-t border-white/10 bg-[#14161B] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-[200px] flex-1 items-center gap-3">
            <label
              htmlFor="angle-360-slider"
              className="font-mono text-xs text-zinc-400 whitespace-nowrap tabular-nums"
            >
              0°–360°
            </label>
            <input
              id="angle-360-slider"
              type="range"
              min={0}
              max={360}
              step={1}
              value={Math.round(angle)}
              onChange={(e) => {
                setAutoRotate(false);
                setAngle(Number(e.target.value));
              }}
              aria-label="Slider sudut rotasi 360 derajat"
              className="kuro-range w-full"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                autoRotate
                  ? 'border-orange-500 bg-orange-500/20 text-orange-300'
                  : 'border-white/15 bg-[#1B1E25] text-zinc-200 hover:border-white/30'
              }`}
            >
              {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoRotate ? 'Jeda Putar' : 'Auto-Rotate'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoRotate(false);
                setAngle(35);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/30 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset View</span>
            </button>
          </div>
        </div>

        {/* Angle Quick-Jump Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-2.5">
          {ANGLE_PRESETS.map((preset) => (
            <button
              key={preset.angle}
              type="button"
              onClick={() => {
                setAutoRotate(false);
                setAngle(preset.angle);
              }}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                Math.abs(Math.round(angle) - preset.angle) <= 8
                  ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                  : 'border-white/10 bg-[#1B1E25] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
