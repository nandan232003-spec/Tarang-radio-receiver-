import type { BandConfig, BandId, RadioStation, SignalTelemetry } from '../types/radio';

export const BANDS: Record<BandId, BandConfig> = {
  india: {
    id: 'india',
    label: 'India FM',
    shortLabel: 'India',
    unit: 'MHz',
    minFreq: 87.5,
    maxFreq: 108.0,
    stepSmall: 0.1,
    stepLarge: 0.5,
    decimals: 2,
    defaultModulation: 'WFM',
    captureRadius: 0.25,
    spanNarrow: 3.0,
    spanWide: 10.0,
    description: 'VHF FM Broadcast across India (87.5 – 108.0 MHz)',
  },
  fm: {
    id: 'fm',
    label: 'World FM',
    shortLabel: 'World FM',
    unit: 'MHz',
    minFreq: 87.5,
    maxFreq: 108.0,
    stepSmall: 0.1,
    stepLarge: 0.5,
    decimals: 2,
    defaultModulation: 'WFM',
    captureRadius: 0.25,
    spanNarrow: 3.0,
    spanWide: 10.0,
    description: 'International VHF FM Broadcast (87.5 – 108.0 MHz)',
  },
  am: {
    id: 'am',
    label: 'AM / MW',
    shortLabel: 'AM / MW',
    unit: 'kHz',
    minFreq: 530,
    maxFreq: 1700,
    stepSmall: 10,
    stepLarge: 50,
    decimals: 0,
    defaultModulation: 'AM',
    captureRadius: 16,
    spanNarrow: 160,
    spanWide: 600,
    description: 'Medium Wave News & Talk (530 – 1700 kHz)',
  },
  sw: {
    id: 'sw',
    label: 'Shortwave HF',
    shortLabel: 'Shortwave',
    unit: 'MHz',
    minFreq: 3.2,
    maxFreq: 21.8,
    stepSmall: 0.05,
    stepLarge: 0.5,
    decimals: 2,
    defaultModulation: 'HF',
    captureRadius: 0.18,
    spanNarrow: 2.0,
    spanWide: 8.0,
    description: 'Long-Range HF Shortwave (3.2 – 21.8 MHz)',
  },
};

export const BAND_ORDER: BandId[] = ['india', 'fm', 'am', 'sw'];

export function clampFrequency(freq: number, band: BandConfig): number {
  const clamped = Math.min(band.maxFreq, Math.max(band.minFreq, freq));
  return Number(clamped.toFixed(band.decimals));
}

export function formatFrequency(freq: number, band: BandConfig): string {
  return freq.toFixed(band.decimals);
}

export function dbmToSUnits(dbm: number): string {
  if (dbm >= -43) return 'S9+20';
  if (dbm >= -53) return 'S9+10';
  if (dbm >= -63) return 'S9';
  if (dbm >= -69) return 'S8';
  if (dbm >= -75) return 'S7';
  if (dbm >= -81) return 'S6';
  if (dbm >= -87) return 'S5';
  if (dbm >= -93) return 'S4';
  if (dbm >= -97) return 'S3';
  if (dbm >= -101) return 'S2';
  return 'S1';
}

export function computeSignalTelemetry(
  tunedFreq: number,
  band: BandConfig,
  stations: RadioStation[],
  squelchDbm: number,
  streamState: SignalTelemetry['streamState'],
  streamSource: SignalTelemetry['streamSource'],
  isPoweredOn = true
): SignalTelemetry {
  if (!isPoweredOn) {
    return {
      tunedFreq,
      lockedStation: null,
      nearestStation: null,
      distanceFreq: Infinity,
      signalDbm: -105,
      snrDb: 0,
      sUnits: 'S0',
      isLocked: false,
      isSquelched: true,
      streamState: 'idle',
      streamSource: 'none',
    };
  }

  const noiseFloor = -102;
  let nearest: RadioStation | null = null;
  let minDelta = Infinity;

  for (const s of stations) {
    const d = Math.abs(s.frequency - tunedFreq);
    if (d < minDelta) {
      minDelta = d;
      nearest = s;
    }
  }

  if (!nearest) {
    return {
      tunedFreq,
      lockedStation: null,
      nearestStation: null,
      distanceFreq: Infinity,
      signalDbm: noiseFloor,
      snrDb: 0,
      sUnits: 'S1',
      isLocked: false,
      isSquelched: noiseFloor < squelchDbm,
      streamState,
      streamSource,
    };
  }

  // Lorentzian-like IF filter selectivity curve
  const normOffset = minDelta / (band.captureRadius * 0.45);
  const selectivity = 1 / (1 + normOffset * normOffset * 2.2);
  const peakAboveNoise = Math.max(12, nearest.baseSignalDbm - noiseFloor);
  const signalDbm = Math.round(noiseFloor + peakAboveNoise * selectivity);
  const snrDb = Number(Math.max(0, signalDbm - noiseFloor).toFixed(1));
  const isLocked = minDelta <= band.captureRadius * 0.65;
  const isSquelched = signalDbm < squelchDbm;

  return {
    tunedFreq,
    lockedStation: isLocked ? nearest : null,
    nearestStation: nearest,
    distanceFreq: minDelta,
    signalDbm,
    snrDb,
    sUnits: dbmToSUnits(signalDbm),
    isLocked,
    isSquelched,
    streamState,
    streamSource,
  };
}
