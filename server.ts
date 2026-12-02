import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import dns from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type BandId = 'india' | 'fm' | 'am' | 'sw';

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
  lastcheckok: number;
  clickcount: number;
  state?: string;
}

interface NormalizedStation {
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

const RADIO_BROWSER_HOSTS = [
  'https://de1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

const BAND_SPECS: Record<
  BandId,
  { min: number; max: number; step: number; unit: 'MHz' | 'kHz'; decimals: number }
> = {
  india: { min: 87.5, max: 108.0, step: 0.2, unit: 'MHz', decimals: 2 },
  fm: { min: 87.5, max: 108.0, step: 0.2, unit: 'MHz', decimals: 2 },
  am: { min: 530, max: 1700, step: 10, unit: 'kHz', decimals: 0 },
  sw: { min: 3.2, max: 21.8, step: 0.15, unit: 'MHz', decimals: 2 },
};

// Curated verified high-uptime HTTPS streams used as fallback or initial seed
const CURATED_FALLBACKS: Record<BandId, Omit<NormalizedStation, 'proxyUrl'>[]> = {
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
      homepage: 'https://www.radiofrance.fr/fip',
      baseSignalDbm: -48,
    },
    {
      id: 'curated-fm-4',
      name: 'SomaFM Drone Zone',
      frequency: 101.9,
      band: 'fm',
      unit: 'MHz',
      country: 'United States',
      countryCode: 'US',
      state: 'California',
      category: 'Electronic & Ambient',
      language: 'English',
      tags: ['space', 'ambient', 'drone'],
      codec: 'MP3',
      bitrate: 128,
      votes: 14000,
      streamUrl: 'https://ice2.somafm.com/dronezone-128-mp3',
      homepage: 'https://somafm.com',
      baseSignalDbm: -51,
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
      homepage: 'https://www.wnyc.org',
      baseSignalDbm: -56,
    },
    {
      id: 'curated-am-3',
      name: 'SomaFM Space Station',
      frequency: 1130,
      band: 'am',
      unit: 'kHz',
      country: 'United States',
      countryCode: 'US',
      state: 'California',
      category: 'Electronic & Ambient',
      language: 'English',
      tags: ['space', 'telemetry', 'ambient'],
      codec: 'MP3',
      bitrate: 128,
      votes: 9800,
      streamUrl: 'https://ice2.somafm.com/spacestation-128-mp3',
      homepage: 'https://somafm.com',
      baseSignalDbm: -58,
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
      homepage: 'https://somafm.com',
      baseSignalDbm: -59,
    },
    {
      id: 'curated-sw-3',
      name: 'SomaFM DEF CON Radio',
      frequency: 15.42,
      band: 'sw',
      unit: 'MHz',
      country: 'United States',
      countryCode: 'US',
      state: 'Nevada',
      category: 'World & Shortwave',
      language: 'English',
      tags: ['hacker', 'electronic', 'shortwave'],
      codec: 'MP3',
      bitrate: 128,
      votes: 11800,
      streamUrl: 'https://ice2.somafm.com/defcon-128-mp3',
      homepage: 'https://somafm.com',
      baseSignalDbm: -61,
    },
  ],
};

// Server-side station registry prevents arbitrary URL proxying
const stationUrlRegistry = new Map<string, string>();
const MAX_REGISTRY_SIZE = 2500;

function registerStationUrl(id: string, url: string) {
  if (stationUrlRegistry.size >= MAX_REGISTRY_SIZE) {
    const firstKey = stationUrlRegistry.keys().next().value;
    if (firstKey) stationUrlRegistry.delete(firstKey);
  }
  stationUrlRegistry.set(id, url);
}

// Seed curated URLs immediately
for (const bandList of Object.values(CURATED_FALLBACKS)) {
  for (const s of bandList) {
    registerStationUrl(s.id, s.streamUrl);
  }
}

// In-memory response cache (60 seconds)
const queryCache = new Map<string, { expiresAt: number; data: NormalizedStation[] }>();

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function extractEmbeddedFrequency(name: string, band: BandId): number | null {
  const spec = BAND_SPECS[band];
  if (band === 'fm' || band === 'india') {
    const match = name.match(/\b(8[7-9]|9[0-9]|10[0-8])\.\d\b/);
    if (match) {
      const val = Number(match[0]);
      if (val >= spec.min && val <= spec.max) return Number(val.toFixed(2));
    }
  } else if (band === 'am') {
    const match = name.match(/\b([5-9]\d0|1[0-6]\d0)\b/);
    if (match) {
      const val = Number(match[0]);
      if (val >= spec.min && val <= spec.max) return val;
    }
  }
  return null;
}

function inferStationState(item: RawRadioBrowserStation): string {
  const rawState = (item.state || '').replace(/[\r\n\t]+/g, ' ').trim();
  if (rawState.length >= 2) {
    return rawState.slice(0, 36);
  }
  const haystack = `${item.name || ''} ${item.tags || ''}`.toLowerCase();
  const cityRules: [RegExp, string][] = [
    [/\b(mumbai|pune|nagpur|nashik|marathi|maharashtra)\b/, 'Maharashtra'],
    [/\b(delhi|noida|gurgaon|gurugram|ncr)\b/, 'Delhi NCR'],
    [/\b(bengaluru|bangalore|mysore|karnataka|kannada)\b/, 'Karnataka'],
    [/\b(chennai|madurai|coimbatore|tamil|madras)\b/, 'Tamil Nadu'],
    [/\b(kolkata|calcutta|bengali|bangla|siliguri)\b/, 'West Bengal'],
    [/\b(hyderabad|telangana|warangal|telugu)\b/, 'Telangana'],
    [/\b(jaipur|udaipur|jodhpur|rajasthan)\b/, 'Rajasthan'],
    [/\b(ahmedabad|surat|vadodara|gujarat|gujarati)\b/, 'Gujarat'],
    [/\b(lucknow|varanasi|kanpur|agra|prayagraj|up)\b/, 'Uttar Pradesh'],
    [/\b(patna|bihar|bhojpuri)\b/, 'Bihar'],
    [/\b(kochi|cochin|trivandrum|kerala|malayalam)\b/, 'Kerala'],
    [/\b(chandigarh|amritsar|ludhiana|punjab|punjabi)\b/, 'Punjab & Chandigarh'],
    [/\b(bhopal|indore|madhya pradesh)\b/, 'Madhya Pradesh'],
    [/\b(london|manchester|bbc|uk)\b/, 'United Kingdom'],
    [/\b(new york|nyc|wnyc|wqxr)\b/, 'New York'],
    [/\b(california|san francisco|los angeles|somafm)\b/, 'California'],
    [/\b(paris|france|fip)\b/, 'Île-de-France'],
    [/\b(tokyo|japan|nhk)\b/, 'Tokyo'],
    [/\b(berlin|munich|germany)\b/, 'Berlin'],
  ];

  for (const [pattern, label] of cityRules) {
    if (pattern.test(haystack)) return label;
  }

  return (item.countrycode || '').toUpperCase() === 'IN' ? 'All India' : 'National';
}

function inferStationCategory(item: RawRadioBrowserStation, band: BandId): string {
  const text = `${item.name || ''} ${item.tags || ''} ${item.language || ''}`.toLowerCase();
  if (/(news|talk|info|public radio|bbc|npr|sport|debate)/.test(text) || band === 'am') {
    return 'News & Talk';
  }
  if (/(classical|bhakti|devotional|bhajan|kirtan|sangeet|carnatic|hindustani|gurbani|quran|spiritual)/.test(text)) {
    return 'Classical & Devotional';
  }
  if (/(jazz|blues|lounge|soul|bossa|chill)/.test(text)) {
    return 'Jazz & Lounge';
  }
  if (/(ambient|electronic|techno|house|trance|lofi|lo-fi|synth|space|drone)/.test(text)) {
    return 'Electronic & Ambient';
  }
  if (/(bollywood|hindi|punjabi|tamil|telugu|malayalam|marathi|bengali|desi|filmi|mirchi)/.test(text)) {
    return 'Bollywood & Regional';
  }
  if (/(shortwave|world|international|hf|dx)/.test(text) || band === 'sw') {
    return 'World & Shortwave';
  }
  return 'Pop & Retro';
}

function assignBandFrequencies(
  rawList: RawRadioBrowserStation[],
  band: BandId
): NormalizedStation[] {
  const spec = BAND_SPECS[band];
  const usedSlots = new Set<number>();
  const totalSlots = Math.floor((spec.max - spec.min) / spec.step);

  const normalizeSlot = (freq: number) =>
    Math.round((freq - spec.min) / spec.step);

  const slotToFreq = (slot: number) => {
    const raw = spec.min + slot * spec.step;
    return Number(raw.toFixed(spec.decimals));
  };

  const results: NormalizedStation[] = [];

  for (const item of rawList) {
    const resolved = (item.url_resolved || item.url || '').trim();
    if (!resolved.startsWith('https://')) continue;
    if (item.hls === 1) continue;
    if (!item.stationuuid || !/^[a-zA-Z0-9_-]{1,64}$/.test(item.stationuuid)) continue;

    let slot: number | null = null;
    const embedded = extractEmbeddedFrequency(item.name || '', band);
    if (embedded !== null) {
      const candidateSlot = normalizeSlot(embedded);
      if (candidateSlot >= 0 && candidateSlot <= totalSlots && !usedSlots.has(candidateSlot)) {
        slot = candidateSlot;
      }
    }

    if (slot === null) {
      const startSlot = hashString(item.stationuuid) % (totalSlots + 1);
      for (let offset = 0; offset <= totalSlots; offset++) {
        const candidate = (startSlot + offset) % (totalSlots + 1);
        if (!usedSlots.has(candidate)) {
          slot = candidate;
          break;
        }
      }
    }

    if (slot === null) break;
    usedSlots.add(slot);

    const frequency = slotToFreq(slot);
    const cleanName = (item.name || 'Unknown Signal')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 80);

    const tags = (item.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);

    const voteBonus = Math.min(18, Math.floor(Math.log10(Math.max(10, item.votes || 10)) * 4));
    const baseSignalDbm = band === 'sw' ? -68 + Math.min(14, voteBonus) : -62 + voteBonus;

    registerStationUrl(item.stationuuid, resolved);

    results.push({
      id: item.stationuuid,
      name: cleanName,
      frequency,
      band,
      unit: spec.unit,
      country: (item.country || 'International').slice(0, 40),
      countryCode: (item.countrycode || 'INTL').slice(0, 4),
      state: inferStationState(item),
      category: inferStationCategory(item, band),
      language: (item.language || 'Multilingual').split(',')[0].trim().slice(0, 32) || 'Multilingual',
      tags,
      codec: (item.codec || 'MP3').toUpperCase().slice(0, 8),
      bitrate: Number(item.bitrate) > 0 ? Number(item.bitrate) : 128,
      votes: Number(item.votes) || 0,
      streamUrl: resolved,
      proxyUrl: `/api/stream/${encodeURIComponent(item.stationuuid)}`,
      homepage: (item.homepage || '').startsWith('https://') ? item.homepage : '',
      baseSignalDbm,
    });
  }

  return results.sort((a, b) => a.frequency - b.frequency);
}

async function fetchFromRadioBrowser(pathAndQuery: string): Promise<RawRadioBrowserStation[]> {
  for (const host of RADIO_BROWSER_HOSTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const resp = await fetch(`${host}${pathAndQuery}`, {
        headers: {
          'User-Agent': 'TarangRadioReceiver/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as unknown;
        if (Array.isArray(json)) {
          return json as RawRadioBrowserStation[];
        }
      }
    } catch {
      clearTimeout(timer);
    }
  }
  throw new Error('All Radio Browser mirrors timed out');
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) {
      const v4Part = lower.replace('::ffff:', '');
      if (net.isIPv4(v4Part)) return isPrivateOrBlockedIp(v4Part);
    }
    return false;
  }

  return true;
}

async function assertSafeRemoteUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Unsupported URL protocol');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Blocked local hostname');
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Blocked private IP address');
    }
    return parsed;
  }
  const records = await dns.lookup(hostname, { all: true });
  if (!records.length) {
    throw new Error('DNS resolution returned no records');
  }
  for (const record of records) {
    if (isPrivateOrBlockedIp(record.address)) {
      throw new Error('Resolved IP is in a blocked range');
    }
  }
  return parsed;
}

async function fetchStreamFollowingSafeRedirects(
  initialUrl: string,
  signal: AbortSignal
): Promise<globalThis.Response> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop < 4; hop++) {
    const validatedUrl = await assertSafeRemoteUrl(currentUrl);
    const resp = await fetch(validatedUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal,
      headers: {
        'User-Agent': 'TarangRadioReceiver/1.0',
        Accept: 'audio/*, application/ogg, */*;q=0.5',
      },
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location');
      if (!location) {
        throw new Error('Redirect without location');
      }
      currentUrl = new URL(location, validatedUrl).toString();
      continue;
    }

    return resp;
  }
  throw new Error('Too many redirects');
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', registeredStations: stationUrlRegistry.size });
  });

  app.get('/api/stations', async (req: Request, res: Response) => {
    try {
      const rawBand = String(req.query.band || 'india').toLowerCase();
      const band: BandId =
        rawBand === 'fm' || rawBand === 'am' || rawBand === 'sw' || rawBand === 'india'
          ? rawBand
          : 'india';
      const q = String(req.query.q || '').trim().slice(0, 80);
      const tag = String(req.query.tag || '').trim().slice(0, 40);
      const countrycode = String(req.query.countrycode || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 2);
      const limitNum = Math.min(64, Math.max(8, Number(req.query.limit) || 36));

      const cacheKey = `${band}|${q}|${tag}|${countrycode}|${limitNum}`;
      const cached = queryCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.json({ band, stations: cached.data, source: 'cache' });
        return;
      }

      const params = new URLSearchParams({
        hidebroken: 'true',
        order: q ? 'votes' : 'clickcount',
        reverse: 'true',
        limit: String(limitNum * 2),
      });

      if (q) {
        params.set('name', q);
      } else if (tag) {
        params.set('tag', tag);
      } else if (band === 'india') {
        params.set('countrycode', countrycode || 'IN');
      } else if (band === 'am') {
        params.set('tag', 'news');
      } else if (band === 'sw') {
        params.set('tag', 'talk');
      }

      if (countrycode && band !== 'india') {
        params.set('countrycode', countrycode);
      }

      const raw = await fetchFromRadioBrowser(`/json/stations/search?${params.toString()}`);
      let stations = assignBandFrequencies(raw, band).slice(0, limitNum);

      // If strict name search returned few hits, also try tag search
      if (q && stations.length < 4) {
        const tagParams = new URLSearchParams({
          hidebroken: 'true',
          order: 'votes',
          reverse: 'true',
          tag: q.toLowerCase(),
          limit: '30',
        });
        const tagRaw = await fetchFromRadioBrowser(`/json/stations/search?${tagParams.toString()}`);
        const combined = [...raw, ...tagRaw];
        stations = assignBandFrequencies(combined, band).slice(0, limitNum);
      }

      if (stations.length === 0 && !q) {
        stations = CURATED_FALLBACKS[band].map((s) => ({
          ...s,
          proxyUrl: `/api/stream/${encodeURIComponent(s.id)}`,
        }));
      }

      queryCache.set(cacheKey, {
        expiresAt: Date.now() + 60_000,
        data: stations,
      });

      res.json({ band, stations, source: 'live' });
    } catch {
      const rawBand = String(req.query.band || 'india').toLowerCase();
      const band: BandId =
        rawBand === 'fm' || rawBand === 'am' || rawBand === 'sw' || rawBand === 'india'
          ? rawBand
          : 'india';
      const fallbackStations = CURATED_FALLBACKS[band].map((s) => ({
        ...s,
        proxyUrl: `/api/stream/${encodeURIComponent(s.id)}`,
      }));
      res.json({ band, stations: fallbackStations, source: 'fallback' });
    }
  });

  app.get('/api/stream/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid station identifier' });
      return;
    }

    const targetUrl = stationUrlRegistry.get(id);
    if (!targetUrl) {
      res.status(404).json({ error: 'Station not found in active receiver registry' });
      return;
    }

    const controller = new AbortController();
    const connectTimer = setTimeout(() => controller.abort(), 10_000);

    req.on('close', () => {
      clearTimeout(connectTimer);
      controller.abort();
    });

    try {
      const upstream = await fetchStreamFollowingSafeRedirects(targetUrl, controller.signal);
      clearTimeout(connectTimer);

      if (!upstream.ok || !upstream.body) {
        res.status(502).json({ error: 'Upstream radio transmitter unavailable' });
        return;
      }

      const contentType = (upstream.headers.get('content-type') || 'audio/mpeg').toLowerCase();
      if (
        contentType.includes('text/html') ||
        contentType.includes('application/json') ||
        contentType.includes('application/javascript')
      ) {
        controller.abort();
        res.status(415).json({ error: 'Unsupported non-audio stream response' });
        return;
      }

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('stream/web').ReadableStream);
      nodeStream.on('error', () => {
        if (!res.writableEnded) res.end();
      });
      nodeStream.pipe(res);
    } catch {
      clearTimeout(connectTimer);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to lock onto radio stream' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(
          [
            'export function createHotContext() {',
            '  return { accept() {}, dispose() {}, prune() {}, invalidate() {}, decline() {}, on() {}, off() {}, send() {}, data: {} };',
            '}',
            'export function updateStyle(id, css) {',
            '  let el = document.querySelector(\'style[data-vite-dev-id="\' + id + \'"]\');',
            '  if (!el) {',
            '    el = document.createElement("style");',
            '    el.setAttribute("data-vite-dev-id", id);',
            '    document.head.appendChild(el);',
            '  }',
            '  el.textContent = css;',
            '}',
            'export function removeStyle(id) {',
            '  const el = document.querySelector(\'style[data-vite-dev-id="\' + id + \'"]\');',
            '  if (el) el.remove();',
            '}',
            'export function injectQuery(url) { return url; }',
            'export const ErrorOverlay = class {};',
          ].join('\n')
        );
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Tarang Radio Receiver server listening on port ${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
