import type { BandId, RadioStation } from '../types/radio';
import { BANDS } from './bands';

interface RawRadioBrowserStation {
  stationuuid: string;
  name: string;
  url_resolved: string;
  url: string;
  homepage: string;
  tags: string;
  country: string;
  countrycode: string;
  language: string;
  votes: number;
  codec: string;
  bitrate: number;
  hls: number;
  state?: string;
}

const RADIO_BROWSER_HOSTS = [
  'https://de1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

const CURATED_FALLBACKS: Record<BandId, RadioStation[]> = {
  india: [
    {
      id: 'curated-in-1',
      name: 'Vividh Bharati & Hindi Gold',
      frequency: 98.3,
      band: 'india',
      unit: 'MHz',
      country: 'India',
      countryCode: 'IN',
      state: 'Maharashtra',
      category: 'Bollywood & Hindi',
      language: 'Hindi',
      tags: ['hindi', 'bollywood', 'classic'],
      codec: 'MP3',
      bitrate: 128,
      votes: 42000,
      streamUrl: 'https://azuracast.vibesounds.in:8010/radio.mp3',
      proxyUrl: '/api/stream/curated-in-1',
      homepage: '',
      baseSignalDbm: -44,
    },
    {
      id: 'curated-in-2',
      name: 'Bollywood Gaane Purane',
      frequency: 91.1,
      band: 'india',
      unit: 'MHz',
      country: 'India',
      countryCode: 'IN',
      state: 'Delhi NCR',
      category: 'Pop & Retro',
      language: 'Hindi',
      tags: ['bollywood', 'retro', 'hindi'],
      codec: 'MP3',
      bitrate: 128,
      votes: 43800,
      streamUrl: 'https://stream.zeno.fm/6n6ewddtad0uv',
      proxyUrl: '/api/stream/curated-in-2',
      homepage: '',
      baseSignalDbm: -46,
    },
    {
      id: 'curated-in-3',
      name: 'Radio Mirchi Retro 90s',
      frequency: 93.5,
      band: 'india',
      unit: 'MHz',
      country: 'India',
      countryCode: 'IN',
      state: 'Maharashtra',
      category: 'Pop & Retro',
      language: 'Hindi',
      tags: ['90s', 'hindi', 'fm'],
      codec: 'MP3',
      bitrate: 128,
      votes: 18500,
      streamUrl: 'https://eu8.fastcast4u.com/proxy/clyedupq?mp=/1',
      proxyUrl: '/api/stream/curated-in-3',
      homepage: '',
      baseSignalDbm: -49,
    },
  ],
  fm: [
    {
      id: 'curated-fm-1',
      name: 'SomaFM Groove Salad',
      frequency: 89.5,
      band: 'fm',
      unit: 'MHz',
      country: 'United States',
      countryCode: 'US',
      state: 'California',
      category: 'Electronic & Ambient',
      language: 'English',
      tags: ['ambient', 'electronic', 'chill'],
      codec: 'MP3',
      bitrate: 128,
      votes: 28000,
      streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
      proxyUrl: '/api/stream/curated-fm-1',
      homepage: 'https://somafm.com',
      baseSignalDbm: -45,
    },
    {
      id: 'curated-fm-2',
      name: 'Radio Paradise Main Mix',
      frequency: 94.7,
      band: 'fm',
      unit: 'MHz',
      country: 'United States',
      countryCode: 'US',
      state: 'California',
      category: 'Pop & Retro',
      language: 'English',
      tags: ['eclectic', 'rock', 'indie'],
      codec: 'AAC',
      bitrate: 128,
      votes: 35000,
      streamUrl: 'https://stream.radioparadise.com/aac-128',
      proxyUrl: '/api/stream/curated-fm-2',
      homepage: 'https://radioparadise.com',
      baseSignalDbm: -43,
    },
    {
      id: 'curated-fm-3',
      name: 'FIP Paris FM',
      frequency: 105.1,
      band: 'fm',
      unit: 'MHz',
      country: 'France',
      countryCode: 'FR',
      state: 'Île-de-France',
      category: 'Jazz & Lounge',
      language: 'French',
      tags: ['jazz', 'eclectic', 'world'],
      codec: 'MP3',
      bitrate: 128,
      votes: 21000,
      streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
      proxyUrl: '/api/stream/curated-fm-3',
      homepage: 'https://www.radiofrance.fr/fip',
      baseSignalDbm: -48,
    },
  ],
  am: [
    {
      id: 'curated-am-1',
      name: 'France Info MW News',
      frequency: 710,
      band: 'am',
      unit: 'kHz',
      country: 'France',
      countryCode: 'FR',
      state: 'Île-de-France',
      category: 'News & Talk',
      language: 'French',
      tags: ['news', 'talk'],
      codec: 'MP3',
      bitrate: 128,
      votes: 12400,
      streamUrl: 'https://icecast.radiofrance.fr/franceinfo-midfi.mp3',
      proxyUrl: '/api/stream/curated-am-1',
      homepage: 'https://www.francetvinfo.fr',
      baseSignalDbm: -54,
    },
    {
      id: 'curated-am-2',
      name: 'WNYC New York AM 820',
      frequency: 820,
      band: 'am',
      unit: 'kHz',
      country: 'United States',
      countryCode: 'US',
      state: 'New York',
      category: 'News & Talk',
      language: 'English',
      tags: ['news', 'public radio', 'talk'],
      codec: 'MP3',
      bitrate: 128,
      votes: 11200,
      streamUrl: 'https://am820.wnyc.org/wnycam-web',
      proxyUrl: '/api/stream/curated-am-2',
      homepage: 'https://www.wnyc.org',
      baseSignalDbm: -56,
    },
  ],
  sw: [
    {
      id: 'curated-sw-1',
      name: 'Radio France Internationale HF',
      frequency: 7.31,
      band: 'sw',
      unit: 'MHz',
      country: 'France',
      countryCode: 'FR',
      state: 'Île-de-France',
      category: 'World & Shortwave',
      language: 'English',
      tags: ['shortwave', 'world', 'news'],
      codec: 'MP3',
      bitrate: 96,
      votes: 16200,
      streamUrl: 'https://rfimonde64k.ice.infomaniak.ch/rfimonde-64.mp3',
      proxyUrl: '/api/stream/curated-sw-1',
      homepage: 'https://www.rfi.fr',
      baseSignalDbm: -57,
    },
    {
      id: 'curated-sw-2',
      name: 'SomaFM Deep Space One',
      frequency: 9.58,
      band: 'sw',
      unit: 'MHz',
      country: 'United States',
      countryCode: 'US',
      state: 'California',
      category: 'Electronic & Ambient',
      language: 'English',
      tags: ['shortwave', 'space', 'deep'],
      codec: 'MP3',
      bitrate: 128,
      votes: 13500,
      streamUrl: 'https://ice2.somafm.com/deepspaceone-128-mp3',
      proxyUrl: '/api/stream/curated-sw-2',
      homepage: 'https://somafm.com',
      baseSignalDbm: -59,
    },
  ],
};

function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  return window.location.protocol === 'capacitor:';
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeDirectStations(
  rawList: RawRadioBrowserStation[],
  band: BandId,
  limit: number
): RadioStation[] {
  const cfg = BANDS[band];
  const step = band === 'india' || band === 'fm' ? 0.2 : cfg.stepSmall;
  const totalSlots = Math.floor((cfg.maxFreq - cfg.minFreq) / step);
  const usedSlots = new Set<number>();
  const results: RadioStation[] = [];

  for (const item of rawList) {
    const resolved = (item.url_resolved || item.url || '').trim();
    if (!resolved.startsWith('https://')) continue;
    if (item.hls === 1) continue;
    if (!item.stationuuid) continue;

    let slot: number | null = null;
    const startSlot = hashString(item.stationuuid) % (totalSlots + 1);
    for (let offset = 0; offset <= totalSlots; offset++) {
      const candidate = (startSlot + offset) % (totalSlots + 1);
      if (!usedSlots.has(candidate)) {
        slot = candidate;
        break;
      }
    }
    if (slot === null) break;
    usedSlots.add(slot);

    const frequency = Number((cfg.minFreq + slot * step).toFixed(cfg.decimals));
    const voteBonus = Math.min(18, Math.floor(Math.log10(Math.max(10, item.votes || 10)) * 4));
    const baseSignalDbm = band === 'sw' ? -68 + Math.min(14, voteBonus) : -62 + voteBonus;

    results.push({
      id: item.stationuuid,
      name: (item.name || 'Unknown Signal').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80),
      frequency,
      band,
      unit: cfg.unit,
      country: (item.country || 'International').slice(0, 40),
      countryCode: (item.countrycode || 'INTL').slice(0, 4),
      state: (item.state || '').trim().slice(0, 36) || ((item.countrycode || '').toUpperCase() === 'IN' ? 'All India' : 'National'),
      category: 'Broadcast',
      language: (item.language || 'Multilingual').split(',')[0].trim().slice(0, 32) || 'Multilingual',
      tags: (item.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4),
      codec: (item.codec || 'MP3').toUpperCase().slice(0, 8),
      bitrate: Number(item.bitrate) > 0 ? Number(item.bitrate) : 128,
      votes: Number(item.votes) || 0,
      streamUrl: resolved,
      proxyUrl: resolved,
      homepage: (item.homepage || '').startsWith('https://') ? item.homepage : '',
      baseSignalDbm,
    });

    if (results.length >= limit) break;
  }

  return results.sort((a, b) => a.frequency - b.frequency);
}

async function fetchDirectFromRadioBrowser(
  band: BandId,
  options: { q?: string; countrycode?: string; limit?: number }
): Promise<RadioStation[]> {
  const limit = options.limit ?? 48;
  const params = new URLSearchParams({
    hidebroken: 'true',
    order: options.q ? 'votes' : 'clickcount',
    reverse: 'true',
    limit: String(limit * 2),
  });

  if (options.q) {
    params.set('name', options.q);
  } else if (options.countrycode) {
    params.set('countrycode', options.countrycode);
  } else if (band === 'india') {
    params.set('countrycode', 'IN');
  } else if (band === 'am') {
    params.set('tag', 'news');
  } else if (band === 'sw') {
    params.set('tag', 'talk');
  }

  for (const host of RADIO_BROWSER_HOSTS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    try {
      const resp = await fetch(`${host}/json/stations/search?${params.toString()}`, {
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as RawRadioBrowserStation[];
        if (Array.isArray(json)) {
          const normalized = normalizeDirectStations(json, band, limit);
          if (normalized.length > 0) return normalized;
        }
      }
    } catch {
      window.clearTimeout(timer);
    }
  }

  return options.q ? [] : CURATED_FALLBACKS[band];
}

export async function fetchStationsDirectory(
  band: BandId,
  options: { q?: string; countrycode?: string; limit?: number } = {}
): Promise<RadioStation[]> {
  const limit = options.limit ?? 56;
  const params = new URLSearchParams({
    band,
    limit: String(limit),
  });
  if (options.q) params.set('q', options.q);
  if (options.countrycode) params.set('countrycode', options.countrycode);

  // Inside native Android APK (Capacitor), skip relative /api proxy and fetch directly over HTTPS
  if (!isNativeCapacitorApp()) {
    try {
      const resp = await fetch(`/api/stations?${params.toString()}`);
      const contentType = resp.headers.get('content-type') || '';
      if (resp.ok && contentType.includes('application/json')) {
        const json = (await resp.json()) as { stations?: RadioStation[] };
        if (Array.isArray(json.stations) && json.stations.length > 0) {
          return json.stations;
        }
      }
    } catch {
      // Fall through to direct HTTPS Radio Browser mirrors
    }
  }

  return fetchDirectFromRadioBrowser(band, { ...options, limit });
}
