import type { BandId, RadioStation } from '../types/radio';

const BAND_CACHE_KEY = 'tarang_band_cache_v1';

export interface OfflineClip {
  id: string;
  stationName: string;
  frequency: number;
  unit: 'MHz' | 'kHz';
  band: BandId;
  durationSec: number;
  mimeType: string;
  createdAt: string;
  blob: Blob;
}

export const OFFLINE_SEED_STATIONS: Record<BandId, RadioStation[]> = {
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
      category: 'Bollywood & Regional',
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
    {
      id: 'curated-in-4',
      name: 'All India Classical Sangeet',
      frequency: 100.1,
      band: 'india',
      unit: 'MHz',
      country: 'India',
      countryCode: 'IN',
      state: 'Uttar Pradesh',
      category: 'Classical & Devotional',
      language: 'Hindi',
      tags: ['classical', 'hindustani', 'sitar'],
      codec: 'MP3',
      bitrate: 128,
      votes: 9200,
      streamUrl: 'https://stream.zeno.fm/r6t9739q8k0uv',
      proxyUrl: '/api/stream/curated-in-4',
      homepage: '',
      baseSignalDbm: -52,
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

export function saveBandCache(band: BandId, stations: RadioStation[]): void {
  try {
    const raw = window.localStorage.getItem(BAND_CACHE_KEY);
    const map: Partial<Record<BandId, { savedAt: string; stations: RadioStation[] }>> = raw
      ? JSON.parse(raw)
      : {};
    map[band] = { savedAt: new Date().toISOString(), stations };
    window.localStorage.setItem(BAND_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBandCache(band: BandId): { stations: RadioStation[]; savedAt: string | null } {
  try {
    const raw = window.localStorage.getItem(BAND_CACHE_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Partial<
        Record<BandId, { savedAt?: string; stations?: RadioStation[] }>
      >;
      const entry = map[band];
      if (entry?.stations && Array.isArray(entry.stations) && entry.stations.length > 0) {
        return { stations: entry.stations, savedAt: entry.savedAt || null };
      }
    }
  } catch {
    // Ignore parse errors
  }
  return { stations: OFFLINE_SEED_STATIONS[band] || [], savedAt: null };
}

export function clearAllBandCache(): void {
  try {
    window.localStorage.removeItem(BAND_CACHE_KEY);
  } catch {
    // Ignore
  }
}

const DB_NAME = 'tarang_offline_vault';
const DB_VERSION = 1;
const CLIP_STORE = 'clips';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CLIP_STORE)) {
        db.createObjectStore(CLIP_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflineClip(clip: OfflineClip): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CLIP_STORE, 'readwrite');
    tx.objectStore(CLIP_STORE).put(clip);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listOfflineClips(): Promise<OfflineClip[]> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return [];
  const db = await openVaultDb();
  const items = await new Promise<OfflineClip[]>((resolve, reject) => {
    const tx = db.transaction(CLIP_STORE, 'readonly');
    const req = tx.objectStore(CLIP_STORE).getAll();
    req.onsuccess = () => {
      const list = Array.isArray(req.result) ? (req.result as OfflineClip[]) : [];
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items;
}

export async function deleteOfflineClip(id: string): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CLIP_STORE, 'readwrite');
    tx.objectStore(CLIP_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
