import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BandConfig, RadioStation, SignalTelemetry } from '../types/radio';
import type { RadioAudioEngine } from '../utils/audioEngine';
import { clampFrequency } from '../utils/bands';

interface SpectrumCanvasProps {
  band: BandConfig;
  tunedFreq: number;
  stations: RadioStation[];
  telemetry: SignalTelemetry;
  scaleZoom: number;
  panOffset: number;
  showPeakLabels: boolean;
  isPoweredOn: boolean;
  audioEngine: RadioAudioEngine;
  onChangeZoom: (nextZoom: number) => void;
  onChangePan: (nextOffset: number) => void;
  onTuneFreq: (freq: number) => void;
}

type ViewMode = 'waterfall' | 'oscilloscope';

function buildColorLut(): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let r = 7;
    let g = 9;
    let b = 14;
    if (t < 0.25) {
      const k = t / 0.25;
      r = Math.round(7 + k * (12 - 7));
      g = Math.round(9 + k * (42 - 9));
      b = Math.round(14 + k * (68 - 14));
    } else if (t < 0.58) {
      const k = (t - 0.25) / 0.33;
      r = Math.round(12 + k * (6 - 12));
      g = Math.round(42 + k * (182 - 42));
      b = Math.round(68 + k * (212 - 68));
    } else if (t < 0.85) {
      const k = (t - 0.58) / 0.27;
      r = Math.round(6 + k * (245 - 6));
      g = Math.round(182 + k * (158 - 182));
      b = Math.round(212 + k * (11 - 212));
    } else {
      const k = (t - 0.85) / 0.15;
      r = Math.round(245 + k * (254 - 245));
      g = Math.round(158 + k * (243 - 158));
      b = Math.round(11 + k * (199 - 11));
    }
    lut[i * 3] = r;
    lut[i * 3 + 1] = g;
    lut[i * 3 + 2] = b;
  }
  return lut;
}

const WATERFALL_LUT = buildColorLut();

export function SpectrumCanvas({
  band,
  tunedFreq,
  stations,
  telemetry,
  scaleZoom,
  panOffset,
  showPeakLabels,
  isPoweredOn,
  audioEngine,
  onChangeZoom,
  onChangePan,
  onTuneFreq,
}: SpectrumCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waterfallBufferRef = useRef<HTMLCanvasElement | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('waterfall');
  const [paused, setPaused] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    freq: number;
    dbm: number;
    stationName?: string;
  } | null>(null);

  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startPan: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startPan: 0,
    moved: false,
  });

  const propsRef = useRef({
    band,
    tunedFreq,
    stations,
    telemetry,
    scaleZoom,
    panOffset,
    showPeakLabels,
    isPoweredOn,
    viewMode,
    paused,
  });
  propsRef.current = {
    band,
    tunedFreq,
    stations,
    telemetry,
    scaleZoom,
    panOffset,
    showPeakLabels,
    isPoweredOn,
    viewMode,
    paused,
  };

  const getSpanAndBounds = (b: BandConfig, tf: number, zoom: number, pan: number) => {
    const span = Math.max(
      b.stepSmall * 4,
      Math.min(b.maxFreq - b.minFreq, b.spanNarrow / zoom)
    );
    const center = clampFrequency(tf + pan, b);
    return {
      span,
      center,
      minFreq: center - span / 2,
      maxFreq: center + span / 2,
    };
  };

  const currentWindow = getSpanAndBounds(band, tunedFreq, scaleZoom, panOffset);
  const panStepAmount = Number((currentWindow.span * 0.25).toFixed(band.decimals));

  const clearWaterfall = () => {
    const wf = waterfallBufferRef.current;
    if (!wf) return;
    const ctx = wf.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, wf.width, wf.height);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!waterfallBufferRef.current) {
      const wf = document.createElement('canvas');
      wf.width = 960;
      wf.height = 240;
      const wfCtx = wf.getContext('2d');
      if (wfCtx) {
        wfCtx.fillStyle = '#07090E';
        wfCtx.fillRect(0, 0, wf.width, wf.height);
      }
      waterfallBufferRef.current = wf;
    }

    const fftBytes = new Uint8Array(512);
    const waveBytes = new Uint8Array(512);
    let animId = 0;
    let frameCount = 0;

    const render = () => {
      animId = window.requestAnimationFrame(render);
      frameCount++;

      const {
        band: b,
        tunedFreq: tf,
        stations: stList,
        telemetry: tel,
        scaleZoom: zoom,
        panOffset: pan,
        showPeakLabels: labelsOn,
        isPoweredOn: powered,
        viewMode: vm,
        paused: isPaused,
      } = propsRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      const { span, minFreq, maxFreq } = getSpanAndBounds(b, tf, zoom, pan);
      const spectrumHeight = Math.floor(height * 0.56);
      const waterfallTop = spectrumHeight + 2;
      const waterfallHeight = height - waterfallTop;

      ctx.fillStyle = '#07090E';
      ctx.fillRect(0, 0, width, height);

      const hasLiveBytes = powered && audioEngine.getFrequencyBytes(fftBytes);
      if (powered) {
        audioEngine.getTimeDomainBytes(waveBytes);
      }

      let audioEnergy = 0;
      if (hasLiveBytes && (tel.streamSource === 'proxy' || tel.streamSource === 'clip')) {
        let sum = 0;
        for (let i = 0; i < 64; i++) sum += fftBytes[i];
        audioEnergy = sum / (64 * 255);
      } else if (powered && tel.isLocked && !tel.isSquelched) {
        const t = frameCount * 0.08;
        audioEnergy = 0.35 + 0.22 * Math.sin(t) + 0.14 * Math.cos(t * 2.3);
      }

      // 1. Frequency Grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
      ctx.lineWidth = 1;
      for (let row = 1; row <= 4; row++) {
        const y = Math.round((spectrumHeight / 5) * row) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const rawStep = span / 8;
      const niceSteps =
        b.id === 'am' ? [10, 20, 50, 100, 200] : [0.1, 0.2, 0.5, 1, 2, 5];
      const tickStep =
        niceSteps.find((s) => s >= rawStep) || niceSteps[niceSteps.length - 1];
      const firstTick = Math.ceil(minFreq / tickStep) * tickStep;

      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';

      for (let f = firstTick; f <= maxFreq + 1e-6; f += tickStep) {
        if (f < b.minFreq || f > b.maxFreq) continue;
        const x = Math.round(((f - minFreq) / span) * width) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, spectrumHeight);
        ctx.stroke();
        ctx.fillText(f.toFixed(b.decimals === 0 ? 0 : 1), x, spectrumHeight - 6);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#475569';
      ['-30 dBm', '-50 dBm', '-70 dBm', '-90 dBm'].forEach((lbl, idx) => {
        const y = Math.round((spectrumHeight / 5) * (idx + 1)) - 4;
        ctx.fillText(lbl, 8, y);
      });

      // 2. RF Spectrum Profile
      const numSamples = Math.min(width, 480);
      const spectrumDb = new Float32Array(numSamples);
      const visibleStations = stList.filter(
        (s) => s.frequency >= minFreq - b.captureRadius && s.frequency <= maxFreq + b.captureRadius
      );

      const tSec = frameCount * 0.05;
      for (let i = 0; i < numSamples; i++) {
        if (!powered) {
          spectrumDb[i] = -105;
          continue;
        }
        const freqAtPx = minFreq + (i / (numSamples - 1)) * span;
        const n1 = Math.sin(i * 0.37 + tSec * 3.1) * 1.8;
        const n2 = Math.cos(i * 0.83 - tSec * 2.4) * 1.4;
        const jitter = (Math.random() - 0.5) * 3.2;
        let dbm = -98 + n1 + n2 + jitter;

        for (const st of visibleStations) {
          const dist = Math.abs(freqAtPx - st.frequency);
          const sigma = b.captureRadius * 0.28;
          if (dist < sigma * 3.8) {
            const lobe = Math.exp(-(dist * dist) / (2 * sigma * sigma));
            const isTuned = tel.lockedStation?.id === st.id;
            let dynamicMod = 0;
            if (isTuned && hasLiveBytes && (tel.streamSource === 'proxy' || tel.streamSource === 'clip')) {
              const binIdx = Math.min(180, Math.floor((dist / (sigma * 3.5)) * 90));
              dynamicMod = (fftBytes[binIdx] / 255) * 10 - 3;
            } else {
              dynamicMod =
                Math.sin(tSec * 2.2 + st.frequency) * 2.5 +
                (isTuned ? audioEnergy * 8 : 0);
            }
            const peakDbm = st.baseSignalDbm + dynamicMod;
            const candidate = -98 + (peakDbm - -98) * lobe;
            if (candidate > dbm) dbm = candidate;
          }
        }

        if (powered && tel.isLocked && !tel.isSquelched && Math.abs(freqAtPx - tf) < b.captureRadius * 0.8) {
          const offsetRatio = Math.abs(freqAtPx - tf) / (b.captureRadius * 0.8);
          const fftBin = Math.min(200, Math.floor(offsetRatio * 120));
          const fftBoost =
            tel.streamSource === 'proxy' || tel.streamSource === 'clip'
              ? (fftBytes[fftBin] / 255) * 9
              : audioEnergy * (1 - offsetRatio) * 7;
          dbm = Math.min(-26, dbm + fftBoost);
        }

        spectrumDb[i] = Math.max(-108, Math.min(-24, dbm));
      }

      const dbToY = (dbm: number) => {
        const norm = (dbm - -108) / (-24 - -108);
        return Math.max(8, Math.min(spectrumHeight - 2, spectrumHeight - norm * (spectrumHeight - 14)));
      };

      ctx.beginPath();
      for (let i = 0; i < numSamples; i++) {
        const x = (i / (numSamples - 1)) * width;
        const y = dbToY(spectrumDb[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.save();
      ctx.lineTo(width, spectrumHeight);
      ctx.lineTo(0, spectrumHeight);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, spectrumHeight);
      grad.addColorStop(0, powered ? 'rgba(6, 182, 212, 0.34)' : 'rgba(71, 85, 105, 0.14)');
      grad.addColorStop(1, 'rgba(6, 182, 212, 0.02)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = powered ? '#06B6D4' : '#475569';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3. Peak Markers & Labels (only when receiver is powered on)
      if (powered) {
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        for (const st of visibleStations) {
          if (st.frequency < minFreq || st.frequency > maxFreq) continue;
          const sx = ((st.frequency - minFreq) / span) * width;
          const sy = dbToY(st.baseSignalDbm);
          const isLocked = tel.lockedStation?.id === st.id;

          ctx.fillStyle = isLocked ? '#F59E0B' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(sx, sy, isLocked ? 3.5 : 2.5, 0, Math.PI * 2);
          ctx.fill();

          if (labelsOn && sx > 36 && sx < width - 36) {
            ctx.fillStyle = isLocked ? '#FDE68A' : '#94A3B8';
            const shortName = st.name.length > 16 ? `${st.name.slice(0, 15)}…` : st.name;
            ctx.fillText(shortName, sx, Math.max(14, sy - 8));
          }
        }
      }

      // 4. Tuned Needle & IF Passband (tracks tunedFreq even when panned!)
      const needleX = Math.round(((tf - minFreq) / span) * width) + 0.5;
      if (needleX >= -20 && needleX <= width + 20) {
        const bwPx = Math.max(10, Math.round(((b.captureRadius * 1.1) / span) * width));
        ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
        ctx.fillRect(needleX - bwPx / 2, 0, bwPx, spectrumHeight);

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(needleX, 0);
        ctx.lineTo(needleX, height);
        ctx.stroke();
      }

      // Divider
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, spectrumHeight + 0.5);
      ctx.lineTo(width, spectrumHeight + 0.5);
      ctx.stroke();

      // 5. Waterfall / Waveform
      if (vm === 'waterfall') {
        const wf = waterfallBufferRef.current;
        if (wf) {
          const wfCtx = wf.getContext('2d');
          if (wfCtx && !isPaused) {
            wfCtx.drawImage(wf, 0, 0, wf.width, wf.height - 2, 0, 2, wf.width, wf.height - 2);
            const rowImg = wfCtx.createImageData(wf.width, 2);
            for (let x = 0; x < wf.width; x++) {
              const sampleIdx = Math.min(numSamples - 1, Math.floor((x / wf.width) * numSamples));
              const db = spectrumDb[sampleIdx];
              const intensity = Math.max(
                0,
                Math.min(255, Math.round(((db - -104) / (-32 - -104)) * 255))
              );
              const r = WATERFALL_LUT[intensity * 3];
              const g = WATERFALL_LUT[intensity * 3 + 1];
              const bVal = WATERFALL_LUT[intensity * 3 + 2];

              const p0 = x * 4;
              const p1 = (wf.width + x) * 4;
              rowImg.data[p0] = r;
              rowImg.data[p0 + 1] = g;
              rowImg.data[p0 + 2] = bVal;
              rowImg.data[p0 + 3] = 255;
              rowImg.data[p1] = r;
              rowImg.data[p1 + 1] = g;
              rowImg.data[p1 + 2] = bVal;
              rowImg.data[p1 + 3] = 255;
            }
            wfCtx.putImageData(rowImg, 0, 0);
          }
          ctx.drawImage(wf, 0, waterfallTop, width, waterfallHeight);
        }

        if (needleX >= 0 && needleX <= width) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(needleX, waterfallTop);
          ctx.lineTo(needleX, height);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#07090E';
        ctx.fillRect(0, waterfallTop, width, waterfallHeight);

        const midY = waterfallTop + waterfallHeight / 2;
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();

        ctx.strokeStyle = '#06B6D4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 256; i++) {
          const x = (i / 255) * width;
          let amp = 0;
          if (powered && !tel.isSquelched) {
            if (tel.streamSource === 'proxy' || tel.streamSource === 'clip') {
              amp = (waveBytes[i * 2] - 128) / 128;
            } else if (tel.isLocked) {
              amp =
                Math.sin(i * 0.22 + frameCount * 0.25) * 0.35 +
                Math.sin(i * 0.55 - frameCount * 0.4) * 0.18 +
                (Math.random() - 0.5) * 0.08;
            } else {
              amp = (Math.random() - 0.5) * 0.28;
            }
          }
          const y = midY + amp * (waterfallHeight * 0.38);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('AF TIME-DOMAIN WAVEFORM', 10, waterfallTop + 16);
      }

      ctx.restore();
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [audioEngine]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      active: true,
      startX: e.clientX,
      startPan: panOffset,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (panDragRef.current.active) {
      const dx = e.clientX - panDragRef.current.startX;
      if (Math.abs(dx) > 4) {
        panDragRef.current.moved = true;
        const deltaFreq = -(dx / rect.width) * currentWindow.span;
        onChangePan(panDragRef.current.startPan + deltaFreq);
      }
    }

    const freq = Number(
      Math.max(
        band.minFreq,
        Math.min(band.maxFreq, currentWindow.minFreq + (x / rect.width) * currentWindow.span)
      ).toFixed(band.decimals)
    );

    const nearest = stations.find((s) => Math.abs(s.frequency - freq) <= band.captureRadius * 0.8);
    const spectrumH = rect.height * 0.56;
    const approxDbm =
      y <= spectrumH
        ? Math.round(-24 - (y / spectrumH) * 84)
        : nearest
          ? nearest.baseSignalDbm
          : -98;

    setHoverInfo({
      x,
      y,
      freq,
      dbm: approxDbm,
      stationName: nearest?.name,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!panDragRef.current.active) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    const wasMoved = panDragRef.current.moved;
    panDragRef.current.active = false;

    if (!wasMoved && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const clickedFreq = currentWindow.minFreq + (x / rect.width) * currentWindow.span;
      const snapped = stations.find(
        (s) => Math.abs(s.frequency - clickedFreq) <= currentWindow.span * 0.035
      );
      const targetFreq = snapped
        ? snapped.frequency
        : Number(
            Math.max(band.minFreq, Math.min(band.maxFreq, clickedFreq)).toFixed(band.decimals)
          );
      onTuneFreq(targetFreq);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const panDelta = (e.deltaX > 0 ? 1 : -1) * currentWindow.span * 0.08;
      onChangePan(panOffset + panDelta);
    } else {
      const factor = e.deltaY < 0 ? 1.2 : 0.82;
      onChangeZoom(Math.max(0.25, Math.min(8, Number((scaleZoom * factor).toFixed(2)))));
    }
  };

  return (
    <section
      aria-label="RF Spectrum and Waterfall Analyzer"
      className="flex flex-col h-full min-h-[420px] lg:min-h-[540px] bg-[#0B0E17] border border-slate-800 rounded overflow-hidden"
    >
      {/* Instrument Stage HUD Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-[#0D121C]">
        <div className="flex items-center gap-3">
          <h2 className="text-xs font-medium tracking-wider uppercase text-slate-300 whitespace-nowrap">
            RF Spectrum & Waterfall
          </h2>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
            Span {currentWindow.span.toFixed(band.decimals === 0 ? 0 : 1)} {band.unit} ({scaleZoom.toFixed(1)}x)
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Left-Right Pan & Zoom In-Out */}
          <div className="flex items-center bg-[#07090E] border border-slate-800 rounded p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => onChangePan(panOffset - panStepAmount)}
              title="Pan spectrum left"
              aria-label="Pan spectrum left"
              className="h-7 w-7 flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangePan(panOffset + panStepAmount)}
              title="Pan spectrum right"
              aria-label="Pan spectrum right"
              className="h-7 w-7 flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeZoom(Math.max(0.25, Number((scaleZoom / 1.5).toFixed(2))))}
              title="Zoom out spectrum"
              aria-label="Zoom out spectrum"
              className="h-7 w-7 flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeZoom(Math.min(8, Number((scaleZoom * 1.5).toFixed(2))))}
              title="Zoom in spectrum"
              aria-label="Zoom in spectrum"
              className="h-7 w-7 flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {(panOffset !== 0 || scaleZoom !== 1) && (
              <button
                type="button"
                onClick={() => {
                  onChangePan(0);
                  onChangeZoom(1);
                }}
                title="Reset pan & zoom"
                aria-label="Reset pan and zoom"
                className="h-7 px-2 flex items-center gap-1 rounded text-amber-300 hover:bg-slate-800 text-[11px] font-mono"
              >
                <Crosshair className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-[#07090E] border border-slate-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('waterfall')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'waterfall'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Waterfall
            </button>
            <button
              type="button"
              onClick={() => setViewMode('oscilloscope')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'oscilloscope'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Waveform
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Resume waterfall' : 'Pause waterfall'}
            aria-label={paused ? 'Resume waterfall' : 'Pause waterfall'}
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={clearWaterfall}
            title="Reset waterfall history"
            aria-label="Reset waterfall history"
            className="h-7 w-7 flex items-center justify-center rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div className="relative flex-1 min-h-[360px] bg-[#07090E]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            panDragRef.current.active = false;
            setHoverInfo(null);
          }}
          onWheel={handleWheel}
          className="w-full h-full block cursor-crosshair touch-none"
        />

        {!isPoweredOn && (
          <div className="pointer-events-none absolute top-3 left-3 bg-[#0B0E17]/95 border border-slate-700 rounded px-2.5 py-1 font-mono text-[11px] text-slate-300">
            Receiver Off · Signal reception stopped
          </div>
        )}

        {hoverInfo && (
          <div className="pointer-events-none absolute top-3 right-3 bg-[#0B0E17]/95 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-xs text-slate-200 tabular-nums">
            <div>
              {hoverInfo.freq.toFixed(band.decimals)} {band.unit} · {isPoweredOn ? `${hoverInfo.dbm} dBm` : 'OFF'}
            </div>
            {isPoweredOn && hoverInfo.stationName && (
              <div className="text-cyan-400 text-[11px] truncate max-w-[200px]">
                {hoverInfo.stationName}
              </div>
            )}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2.5 left-3 font-mono text-[11px] text-slate-400 bg-[#07090E]/80 px-2 py-0.5 rounded border border-slate-800/80">
          Drag to pan left/right · Scroll to zoom · Click peak to tune
        </div>

        <div className="pointer-events-none absolute bottom-2.5 right-3 flex items-center gap-2 bg-[#07090E]/85 px-2.5 py-1 rounded border border-slate-800/80">
          <span className="font-mono text-[10px] text-slate-400">-104 dBm</span>
          <div
            className="w-24 h-2 rounded-xs"
            style={{
              background:
                'linear-gradient(90deg, #07090E 0%, #0C2A44 25%, #06B6D4 60%, #F59E0B 85%, #FEF3C7 100%)',
            }}
          />
          <span className="font-mono text-[10px] text-amber-300">-32 dBm</span>
        </div>
      </div>
    </section>
  );
}
