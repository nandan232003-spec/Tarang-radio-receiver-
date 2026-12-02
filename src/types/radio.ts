export type BandId = 'india' | 'fm' | 'am' | 'sw';

export type ModulationMode = 'WFM' | 'AM' | 'HF';

export interface BandConfig {
  id: BandId;
  label: string;
  shortLabel: string;
  unit: 'MHz' | 'kHz';
  minFreq: number;
  maxFreq: number;
  stepSmall: number;
  stepLarge: number;
  decimals: number;
  defaultModulation: ModulationMode;
  captureRadius: number;
  spanNarrow: number;
  spanWide: number;
  description: string;
}

export interface RadioStation {
  id: string;
  name: string;
  frequency: number;
  band: BandId;
  unit: 'MHz' | 'kHz';
  country: string;
  countryCode: string;
  state: string;
  category: string;
  language: string;
  tags: string[];
  codec: string;
  bitrate: number;
  votes: number;
  streamUrl: string;
  proxyUrl: string;
  homepage: string;
  baseSignalDbm: number;
}

export interface SignalTelemetry {
  tunedFreq: number;
  lockedStation: RadioStation | null;
  nearestStation: RadioStation | null;
  distanceFreq: number;
  signalDbm: number;
  snrDb: number;
  sUnits: string;
  isLocked: boolean;
  isSquelched: boolean;
  streamState:
    | 'idle'
    | 'connecting'
    | 'live'
    | 'fallback'
    | 'reconnecting'
    | 'offline-beacon'
    | 'offline-clip'
    | 'error';
  streamSource: 'proxy' | 'direct' | 'beacon' | 'clip' | 'none';
}

export interface SavedPreset {
  id: string;
  name: string;
  frequency: number;
  band: BandId;
  unit: 'MHz' | 'kHz';
  country: string;
  station: RadioStation;
  savedAt: string;
}
