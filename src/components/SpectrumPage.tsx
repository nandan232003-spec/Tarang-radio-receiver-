import { ArrowLeft, Power } from 'lucide-react';
import type { BandConfig, RadioStation, SignalTelemetry } from '../types/radio';
import type { RadioAudioEngine } from '../utils/audioEngine';
import { formatFrequency } from '../utils/bands';
import { SpectrumCanvas } from './SpectrumCanvas';

interface SpectrumPageProps {
  band: BandConfig;
  tunedFreq: number;
  stations: RadioStation[];
  telemetry: SignalTelemetry;
  scaleZoom: number;
  panOffset: number;
  showPeakLabels: boolean;
  isPoweredOn: boolean;
  audioEngine: RadioAudioEngine;
  onTogglePower: () => void;
  onChangeZoom: (nextZoom: number) => void;
  onChangePan: (nextOffset: number) => void;
  onTuneFreq: (freq: number) => void;
  onBackToTuner: () => void;
}

export function SpectrumPage({
  band,
  tunedFreq,
  stations,
  telemetry,
  scaleZoom,
  panOffset,
  showPeakLabels,
  isPoweredOn,
  audioEngine,
  onTogglePower,
  onChangeZoom,
  onChangePan,
  onTuneFreq,
  onBackToTuner,
}: SpectrumPageProps) {
  return (
    <div className="w-full space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            RF Spectrum & Waterfall
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {band.label} · {formatFrequency(tunedFreq, band)} {band.unit} ·{' '}
            {isPoweredOn
              ? telemetry.lockedStation
                ? `${telemetry.lockedStation.name} (${telemetry.signalDbm} dBm)`
                : `Carrier Search (${telemetry.signalDbm} dBm)`
              : 'Receiver Off · Signal reception stopped'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePower}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isPoweredOn
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-[#0B0E17] border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isPoweredOn ? 'Receiver On · Turn Off' : 'Turn Receiver On'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToTuner}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Tuner</span>
          </button>
        </div>
      </div>

      {/* Full-width Spectrum & Waterfall Analyzer */}
      <div className="min-h-[540px]">
        <SpectrumCanvas
          band={band}
          tunedFreq={tunedFreq}
          stations={stations}
          telemetry={telemetry}
          scaleZoom={scaleZoom}
          panOffset={panOffset}
          showPeakLabels={showPeakLabels}
          isPoweredOn={isPoweredOn}
          audioEngine={audioEngine}
          onChangeZoom={onChangeZoom}
          onChangePan={onChangePan}
          onTuneFreq={onTuneFreq}
        />
      </div>
    </div>
  );
}
