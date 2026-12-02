import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Crosshair,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BandConfig, RadioStation } from '../types/radio';
import { clampFrequency, formatFrequency } from '../utils/bands';

interface TunerDialProps {
  band: BandConfig;
  tunedFreq: number;
  stations: RadioStation[];
  scaleZoom: number;
  panOffset: number;
  onChangeZoom: (nextZoom: number) => void;
  onChangePan: (nextOffset: number) => void;
  onTuneFreq: (freq: number) => void;
  onSeek: (direction: -1 | 1) => void;
}

export function TunerDial({
  band,
  tunedFreq,
  stations,
  scaleZoom,
  panOffset,
  onChangeZoom,
  onChangePan,
  onTuneFreq,
  onSeek,
}: TunerDialProps) {
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingRuler, setIsDraggingRuler] = useState(false);
  const [isDraggingKnob, setIsDraggingKnob] = useState(false);
  const [editingFreq, setEditingFreq] = useState(false);
  const [inputVal, setInputVal] = useState('');

  const dragStartRef = useRef<{
    x: number;
    startFreq: number;
    startPan: number;
    lastAngle: number;
    moved: boolean;
  }>({
    x: 0,
    startFreq: tunedFreq,
    startPan: panOffset,
    lastAngle: 0,
    moved: false,
  });

  const visibleSpan = Math.max(
    band.stepSmall * 4,
    Math.min(band.maxFreq - band.minFreq, band.spanNarrow / scaleZoom)
  );
  const viewCenter = clampFrequency(tunedFreq + panOffset, band);
  const minVisible = viewCenter - visibleSpan / 2;
  const maxVisible = viewCenter + visibleSpan / 2;

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingRuler(true);
    dragStartRef.current = {
      x: e.clientX,
      startFreq: tunedFreq,
      startPan: panOffset,
      lastAngle: 0,
      moved: false,
    };
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRuler) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 3) dragStartRef.current.moved = true;
    const width = rulerRef.current?.clientWidth || 300;
    const freqDelta = -(dx / width) * visibleSpan;
    if (e.shiftKey) {
      // Shift+drag pans the scale left-right without retuning
      onChangePan(dragStartRef.current.startPan + freqDelta);
    } else {
      const next = clampFrequency(dragStartRef.current.startFreq + freqDelta, band);
      onTuneFreq(next);
    }
  };

  const handleRulerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRuler) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDraggingRuler(false);

    // Single click on ruler tunes directly to clicked frequency
    if (!dragStartRef.current.moved && rulerRef.current) {
      const rect = rulerRef.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const clickedFreq = clampFrequency(minVisible + pct * visibleSpan, band);
      onTuneFreq(clickedFreq);
    }
  };

  const getPointerAngle = (clientX: number, clientY: number) => {
    const rect = knobRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
  };

  const handleKnobPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingKnob(true);
    dragStartRef.current = {
      x: e.clientX,
      startFreq: tunedFreq,
      startPan: panOffset,
      lastAngle: getPointerAngle(e.clientX, e.clientY),
      moved: false,
    };
  };

  const handleKnobPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingKnob) return;
    const angle = getPointerAngle(e.clientX, e.clientY);
    let deltaAngle = angle - dragStartRef.current.lastAngle;
    if (deltaAngle > 180) deltaAngle -= 360;
    if (deltaAngle < -180) deltaAngle += 360;
    dragStartRef.current.lastAngle = angle;

    const steps = deltaAngle / 14;
    const next = clampFrequency(tunedFreq + steps * band.stepSmall, band);
    onTuneFreq(next);
  };

  const handleKnobPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingKnob) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsDraggingKnob(false);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.25 : 0.8;
      onChangeZoom(Math.max(0.25, Math.min(8, Number((scaleZoom * factor).toFixed(2)))));
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const panStep = (e.deltaX > 0 ? 1 : -1) * visibleSpan * 0.08;
      onChangePan(panOffset + panStep);
    } else {
      const dir = e.deltaY < 0 ? 1 : -1;
      onTuneFreq(clampFrequency(tunedFreq + dir * band.stepSmall, band));
    }
  };

  const commitManualFrequency = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(inputVal);
    if (!Number.isNaN(parsed)) {
      onChangePan(0);
      onTuneFreq(clampFrequency(parsed, band));
    }
    setEditingFreq(false);
  };

  const knobRotation =
    ((tunedFreq - band.minFreq) / (band.maxFreq - band.minFreq)) * 1080;

  // Dynamic tick interval based on visibleSpan
  const rawStep = visibleSpan / 6;
  const niceSteps =
    band.id === 'am'
      ? [10, 20, 50, 100, 200]
      : [0.1, 0.2, 0.5, 1, 2, 5];
  const tickStep =
    niceSteps.find((s) => s >= rawStep) || niceSteps[niceSteps.length - 1];
  const firstTick = Math.ceil(minVisible / tickStep) * tickStep;
  const ticks: number[] = [];
  for (let t = firstTick; t <= maxVisible + 1e-6; t += tickStep) {
    ticks.push(Number(t.toFixed(band.decimals)));
  }

  const needlePct = ((tunedFreq - minVisible) / visibleSpan) * 100;
  const panStepAmount = Number((visibleSpan * 0.25).toFixed(band.decimals));

  return (
    <div className="space-y-3">
      {/* Scale Header with Left-Right Pan & Zoom In-Out */}
      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangePan(panOffset - panStepAmount)}
            title="Pan scale left"
            aria-label="Pan frequency scale left"
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangePan(panOffset + panStepAmount)}
            title="Pan scale right"
            aria-label="Pan frequency scale right"
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(0.25, Number((scaleZoom / 1.5).toFixed(2))))}
            title="Zoom out frequency scale"
            aria-label="Zoom out frequency scale"
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(8, Number((scaleZoom * 1.5).toFixed(2))))}
            title="Zoom in frequency scale"
            aria-label="Zoom in frequency scale"
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {panOffset !== 0 && (
            <button
              type="button"
              onClick={() => onChangePan(0)}
              title="Center scale on tuned needle"
              aria-label="Center scale on tuned needle"
              className="h-7 px-2 flex items-center gap-1 rounded bg-[#07090E] border border-amber-500/40 text-amber-300 hover:text-amber-200 text-[11px] font-mono"
            >
              <Crosshair className="w-3 h-3" />
              <span>Center</span>
            </button>
          )}
        </div>

        {editingFreq ? (
          <form onSubmit={commitManualFrequency} className="flex items-center gap-1">
            <input
              type="number"
              step={band.stepSmall}
              min={band.minFreq}
              max={band.maxFreq}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onBlur={() => setEditingFreq(false)}
              autoFocus
              className="w-20 bg-[#07090E] border border-cyan-500 rounded px-1.5 py-0.5 font-mono text-xs text-slate-100 tabular-nums focus:outline-none"
            />
            <span className="font-mono text-[11px] text-slate-400">{band.unit}</span>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setInputVal(formatFrequency(tunedFreq, band));
              setEditingFreq(true);
            }}
            className="font-mono text-xs text-cyan-400 hover:text-cyan-300 underline decoration-slate-700 underline-offset-4 whitespace-nowrap"
          >
            {scaleZoom.toFixed(1)}x · Freq
          </button>
        )}
      </div>

      {/* Interactive Frequency Scale Ruler */}
      <div
        ref={rulerRef}
        onPointerDown={handleRulerPointerDown}
        onPointerMove={handleRulerPointerMove}
        onPointerUp={handleRulerPointerUp}
        onWheel={handleWheel}
        role="slider"
        aria-label="Frequency tuning dial"
        aria-valuemin={band.minFreq}
        aria-valuemax={band.maxFreq}
        aria-valuenow={tunedFreq}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onTuneFreq(clampFrequency(tunedFreq + band.stepSmall, band));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onTuneFreq(clampFrequency(tunedFreq - band.stepSmall, band));
          }
        }}
        className="relative h-14 bg-[#07090E] border border-slate-800 rounded overflow-hidden select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
      >
        {/* Station carrier markers on scale */}
        {stations
          .filter((s) => s.frequency >= minVisible && s.frequency <= maxVisible)
          .map((s) => {
            const pct = ((s.frequency - minVisible) / visibleSpan) * 100;
            return (
              <div
                key={s.id}
                style={{ left: `${pct}%` }}
                className="absolute bottom-0 w-0.5 h-3 bg-cyan-400/80 -translate-x-1/2 pointer-events-none"
                title={`${s.frequency} ${s.unit} — ${s.name}`}
              />
            );
          })}

        {/* Frequency Ticks */}
        {ticks.map((t) => {
          if (t < band.minFreq || t > band.maxFreq) return null;
          const pct = ((t - minVisible) / visibleSpan) * 100;
          return (
            <div
              key={t}
              style={{ left: `${pct}%` }}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
            >
              <div className="w-px h-2.5 bg-slate-600" />
              <span className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                {t.toFixed(band.decimals === 0 ? 0 : 1)}
              </span>
            </div>
          );
        })}

        {/* Tuning Needle at tunedFreq */}
        {needlePct >= -2 && needlePct <= 102 && (
          <>
            <div
              aria-hidden="true"
              style={{ left: `${needlePct}%` }}
              className="absolute inset-y-0 w-0.5 bg-amber-400 -translate-x-1/2 pointer-events-none"
            />
            <div
              aria-hidden="true"
              style={{ left: `${needlePct}%` }}
              className="absolute top-0 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-amber-400 pointer-events-none"
            />
          </>
        )}
      </div>

      {/* Rotary VFO Knob + Precision Stepper */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3">
          <div
            ref={knobRef}
            onPointerDown={handleKnobPointerDown}
            onPointerMove={handleKnobPointerMove}
            onPointerUp={handleKnobPointerUp}
            onWheel={handleWheel}
            title="Drag circularly or scroll to fine-tune"
            className="relative w-14 h-14 rounded-full bg-[#131A26] border border-slate-700 flex items-center justify-center cursor-grab active:cursor-grabbing select-none shrink-0"
          >
            <div
              style={{ transform: `rotate(${knobRotation}deg)` }}
              className="w-10 h-10 rounded-full bg-[#0B0E17] border border-slate-700/80 relative flex items-center justify-center"
            >
              <div className="absolute top-1.5 w-1.5 h-2.5 rounded-sm bg-cyan-400" />
              <div className="w-2 h-2 rounded-full bg-slate-700" />
            </div>
          </div>
          <div className="text-xs leading-tight">
            <div className="text-slate-200 font-medium">VFO Dial</div>
            <div className="font-mono text-[11px] text-slate-400 tabular-nums">
              Step {band.stepSmall} {band.unit}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => onSeek(-1)}
            title="Seek previous station"
            aria-label="Seek previous station"
            className="h-9 w-9 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onTuneFreq(clampFrequency(tunedFreq - band.stepSmall, band))}
            title={`Step down ${band.stepSmall} ${band.unit}`}
            aria-label="Step frequency down"
            className="h-9 w-9 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onTuneFreq(clampFrequency(tunedFreq + band.stepSmall, band))}
            title={`Step up ${band.stepSmall} ${band.unit}`}
            aria-label="Step frequency up"
            className="h-9 w-9 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSeek(1)}
            title="Seek next station"
            aria-label="Seek next station"
            className="h-9 w-9 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
