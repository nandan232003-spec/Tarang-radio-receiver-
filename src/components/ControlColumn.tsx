import {
  Activity,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Layers,
  Power,
  Settings,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BandConfig,
  BandId,
  RadioStation,
  SignalTelemetry,
} from '../types/radio';
import { BANDS, BAND_ORDER, formatFrequency } from '../utils/bands';

interface ControlColumnProps {
  band: BandConfig;
  stations: RadioStation[];
  tunedFreq: number;
  telemetry: SignalTelemetry;
  isPoweredOn: boolean;
  isOnline: boolean;
  isScanning: boolean;
  isRecording: boolean;
  volume: number;
  isSavedPreset: boolean;
  onTogglePower: () => void;
  onToggleRecord: () => void;
  onSelectBand: (bandId: BandId) => void;
  onSeek: (direction: -1 | 1) => void;
  onChangeVolume: (vol: number) => void;
  onToggleSavePreset: () => void;
  onOpenAllChannels: () => void;
  onOpenSpectrum: () => void;
  onOpenSettings: () => void;
}

export function ControlColumn({
  band,
  stations,
  tunedFreq,
  telemetry,
  isPoweredOn,
  isOnline,
  isScanning,
  isRecording,
  volume,
  isSavedPreset,
  onTogglePower,
  onToggleRecord,
  onSelectBand,
  onSeek,
  onChangeVolume,
  onToggleSavePreset,
  onOpenAllChannels,
  onOpenSpectrum,
  onOpenSettings,
}: ControlColumnProps) {
  const signalPct = isPoweredOn
    ? Math.max(
        4,
        Math.min(100, Math.round(((telemetry.signalDbm - -105) / (-35 - -105)) * 100))
      )
    : 0;

  let statusText = '○ Receiver Off';
  let statusClass = 'text-slate-400';

  if (isScanning) {
    statusText = '▲ Scanning Band';
    statusClass = 'text-amber-400';
  } else if (telemetry.streamState === 'offline-clip') {
    statusText = '● Playing Offline Clip';
    statusClass = 'text-cyan-400';
  } else if (!isPoweredOn) {
    statusText = !isOnline ? '○ Receiver Off · Offline' : '○ Receiver Off';
    statusClass = !isOnline ? 'text-amber-400' : 'text-slate-400';
  } else if (!isOnline) {
    statusText = telemetry.isLocked ? '▲ Offline · CW Beacon' : '▲ Offline · Recovery Armed';
    statusClass = 'text-amber-400';
  } else if (telemetry.isSquelched) {
    statusText = '○ Squelch Muted';
    statusClass = 'text-slate-400';
  } else if (telemetry.isLocked) {
    if (telemetry.streamState === 'connecting') {
      statusText = '▲ Locking Signal';
      statusClass = 'text-amber-400';
    } else if (telemetry.streamState === 'reconnecting') {
      statusText = '▲ Recovering Signal';
      statusClass = 'text-amber-400';
    } else if (telemetry.streamState === 'error') {
      statusText = '✖ Stream Unreachable';
      statusClass = 'text-rose-400';
    } else {
      statusText = '● Signal Locked';
      statusClass = 'text-emerald-400';
    }
  } else {
    statusText = '○ Carrier Search';
    statusClass = 'text-cyan-400';
  }

  return (
    <aside className="w-full max-w-2xl mx-auto bg-[#0B0E17] border border-slate-800 rounded flex flex-col divide-y divide-slate-800">
      {/* Primary Telemetry & Frequency Readout */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium tracking-wider uppercase text-slate-400">
            Tuned Frequency
          </span>
          <span className={`font-mono text-xs font-medium ${statusClass}`}>
            {statusText}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline">
            <span className="text-4xl font-mono font-bold tracking-tight text-slate-100 tabular-nums">
              {formatFrequency(tunedFreq, band)}
            </span>
            <span className="text-xs font-mono uppercase text-slate-400 ml-2">
              {band.unit}
            </span>
          </div>

          {telemetry.lockedStation && (
            <button
              type="button"
              onClick={onToggleSavePreset}
              title={isSavedPreset ? 'Remove from saved presets' : 'Save station preset'}
              aria-label={isSavedPreset ? 'Remove from saved presets' : 'Save station preset'}
              className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isSavedPreset
                  ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                  : 'bg-[#07090E] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSavedPreset ? 'Saved' : 'Save'}</span>
            </button>
          )}
        </div>

        {/* Active Station Banner with Country & State */}
        <div className="min-h-[38px] flex flex-col justify-center">
          {!isPoweredOn ? (
            <div className="text-xs text-slate-400">
              Receiver Off — Turn receiver on to receive live RF signals.
            </div>
          ) : telemetry.lockedStation ? (
            <>
              <div className="text-sm font-semibold text-cyan-300 truncate">
                {telemetry.lockedStation.name}
              </div>
              <div className="text-xs text-slate-400 truncate">
                <span>{telemetry.lockedStation.country}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{telemetry.lockedStation.state}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {telemetry.lockedStation.bitrate} kbps {telemetry.lockedStation.codec}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400">
              {telemetry.nearestStation
                ? `Nearest carrier: ${formatFrequency(telemetry.nearestStation.frequency, band)} ${band.unit} (${telemetry.nearestStation.name})`
                : 'No carrier signals detected in this band'}
            </div>
          )}
        </div>

        {/* S-Meter & dBm Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between font-mono text-xs tabular-nums">
            <span className="text-slate-400">
              Signal <strong className="text-slate-200 font-semibold">{telemetry.sUnits}</strong>
            </span>
            <span className="text-slate-400">
              {telemetry.signalDbm} dBm <span aria-hidden="true">·</span> SNR {telemetry.snrDb.toFixed(1)} dB
            </span>
          </div>
          <div
            className="h-2 w-full bg-[#07090E] border border-slate-800 rounded-xs overflow-hidden flex"
            role="meter"
            aria-label="Signal strength"
            aria-valuemin={-105}
            aria-valuemax={-35}
            aria-valuenow={telemetry.signalDbm}
          >
            <div
              style={{ width: `${signalPct}%` }}
              className={`h-full transition-[width] duration-150 ${
                telemetry.isLocked ? 'bg-cyan-400' : 'bg-amber-500/80'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Band Selector & All Channels Popup Trigger */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Frequency Band</span>
          <span className="font-mono text-[11px] tabular-nums">
            {band.minFreq}–{band.maxFreq} {band.unit}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {BAND_ORDER.map((id) => {
            const b = BANDS[id];
            const active = b.id === band.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBand(b.id)}
                className={`h-10 px-3 text-xs font-medium rounded border text-left transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                    : 'bg-[#07090E] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenAllChannels}
          className="w-full h-9 px-3 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-cyan-300 hover:border-cyan-500/50 inline-flex items-center justify-between transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Channels by Country & State</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {stations.length}
          </span>
        </button>
      </div>

      {/* FM Control Deck: Left Volume Up/Down Scroll + Left/Right Channel + Big Power Button */}
      <div className="p-4 space-y-3.5">
        <div className="flex items-stretch gap-3">
          {/* Left Side: Up/Down Scrollable Volume Control */}
          <div
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.05 : -0.05;
              onChangeVolume(Math.max(0, Math.min(1, Number((volume + delta).toFixed(2)))));
            }}
            title="Scroll or tap Up/Down to adjust volume"
            className="w-20 shrink-0 bg-[#07090E] border border-slate-800 rounded p-1.5 flex flex-col items-center justify-between gap-1.5 select-none"
          >
            <button
              type="button"
              onClick={() =>
                onChangeVolume(Math.min(1, Number((volume + 0.05).toFixed(2))))
              }
              aria-label="Increase volume"
              title="Volume Up"
              className="w-full h-9 rounded bg-[#0B0E17] border border-slate-800 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ChevronUp className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center justify-center py-1 gap-1 w-full">
              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-300 tabular-nums">
                {volume === 0 || !isPoweredOn ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                )}
                <span>{Math.round(volume * 100)}%</span>
              </div>
              <div className="w-2 h-12 bg-slate-900 border border-slate-800 rounded-xs overflow-hidden flex flex-col justify-end">
                <div
                  style={{ height: `${Math.round(volume * 100)}%` }}
                  className="w-full bg-cyan-400 transition-[height] duration-100"
                />
              </div>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                Vol
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                onChangeVolume(Math.max(0, Number((volume - 0.05).toFixed(2))))
              }
              aria-label="Decrease volume"
              title="Volume Down"
              className="w-full h-9 rounded bg-[#0B0E17] border border-slate-800 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Center/Right: Left Channel · Big FM Power Button · Right Channel */}
          <div className="flex-1 bg-[#07090E] border border-slate-800 rounded p-4 flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => onSeek(-1)}
              aria-label="Previous channel"
              title="Previous channel"
              className="h-20 px-3 sm:px-4 rounded bg-[#0B0E17] border border-slate-800 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 flex flex-col items-center justify-center gap-1 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              <span className="text-[11px] font-medium uppercase tracking-wider">Prev</span>
            </button>

            <button
              type="button"
              onClick={onTogglePower}
              aria-label={isPoweredOn ? 'Turn FM receiver off' : 'Turn FM receiver on and play'}
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 flex flex-col items-center justify-center gap-1.5 font-semibold transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isPoweredOn
                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300 hover:bg-emerald-500/25 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                  : 'bg-cyan-500 border-cyan-300 text-slate-950 hover:bg-cyan-400 shadow-[0_0_24px_rgba(6,182,212,0.28)]'
              }`}
            >
              <Power className="w-8 h-8 shrink-0" aria-hidden="true" />
              <span className="text-xs uppercase tracking-wider">
                {isPoweredOn ? 'FM On' : 'Play FM'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSeek(1)}
              aria-label="Next channel"
              title="Next channel"
              className="h-20 px-3 sm:px-4 rounded bg-[#0B0E17] border border-slate-800 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 flex flex-col items-center justify-center gap-1 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ChevronRight className="w-6 h-6" aria-hidden="true" />
              <span className="text-[11px] font-medium uppercase tracking-wider">Next</span>
            </button>
          </div>
        </div>

        {/* Record & Navigation Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleRecord}
            disabled={!isPoweredOn}
            title={isRecording ? 'Stop recording offline clip' : 'Record live broadcast for offline playback'}
            aria-label={isRecording ? 'Stop recording offline clip' : 'Record live broadcast for offline playback'}
            className={`w-full h-9 px-3 rounded border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isRecording
                ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 hover:bg-rose-500/30'
                : 'bg-[#07090E] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-cyan-300'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Stop Recording</span>
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5 text-rose-400 fill-current shrink-0" aria-hidden="true" />
                <span>Rec Clip</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSpectrum}
            className="w-full h-9 px-3 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-cyan-300 hover:border-cyan-500/50 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>RF Spectrum</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full h-9 px-3 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-cyan-300 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
