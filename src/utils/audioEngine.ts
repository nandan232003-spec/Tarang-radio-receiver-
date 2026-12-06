import type { ModulationMode, RadioStation, SignalTelemetry } from '../types/radio';

type StreamStatusCallback = (
  state: SignalTelemetry['streamState'],
  source: SignalTelemetry['streamSource']
) => void;

export class RadioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private signalGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private heterodyneGain: GainNode | null = null;
  private heterodyneOsc: OscillatorNode | null = null;
  private demodFilter: BiquadFilterNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Offline CW beacon oscillator
  private beaconGain: GainNode | null = null;
  private beaconOsc: OscillatorNode | null = null;
  private beaconTimer: number | null = null;

  // Recording destination
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordStartedAt = 0;

  // Offline clip playback
  private clipAudio: HTMLAudioElement | null = null;
  private clipSource: MediaElementAudioSourceNode | null = null;
  private clipObjectUrl: string | null = null;
  private isPlayingClip = false;

  private proxyAudio: HTMLAudioElement | null = null;
  private proxySource: MediaElementAudioSourceNode | null = null;
  private directAudio: HTMLAudioElement | null = null;

  private activeStation: RadioStation | null = null;
  private activeSourceMode: 'proxy' | 'direct' | 'beacon' | 'clip' | 'none' = 'none';
  private isPoweredOn = false;
  private isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private volume = 0.78;
  private staticMixEnabled = true;
  private modulation: ModulationMode = 'WFM';
  private onStatus: StreamStatusCallback | null = null;

  private fallbackTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private stallTimer: number | null = null;
  private reconnectAttempts = 0;

  setStatusCallback(cb: StreamStatusCallback) {
    this.onStatus = cb;
  }

  setOnlineStatus(online: boolean) {
    const wasOffline = !this.isOnline;
    this.isOnline = online;

    if (!this.isPoweredOn) return;

    if (!online) {
      this.stopStreamElements();
      if (this.activeStation && !this.isPlayingClip) {
        this.startOfflineBeacon();
      }
    } else if (wasOffline && online && this.activeStation && !this.isPlayingClip) {
      // Automatically recover live radio signal when internet reconnects
      this.stopOfflineBeacon();
      const target = this.activeStation;
      this.activeStation = null;
      this.reconnectAttempts = 0;
      this.tuneStation(target);
    }
  }

  private ensureGraph() {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // MediaStreamDestination for offline clip recording
    const recordDest = ctx.createMediaStreamDestination();
    this.recordDest = recordDest;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.78;
    analyser.connect(masterGain);
    analyser.connect(recordDest);
    this.analyser = analyser;

    // Demodulator filter for live signal & offline clips
    const demodFilter = ctx.createBiquadFilter();
    demodFilter.type = 'lowpass';
    demodFilter.frequency.value = 15000;
    demodFilter.Q.value = 0.7;
    demodFilter.connect(analyser);
    this.demodFilter = demodFilter;

    const signalGain = ctx.createGain();
    signalGain.gain.value = 0;
    signalGain.connect(demodFilter);
    this.signalGain = signalGain;

    // Pink-weighted RF noise buffer (3 seconds)
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 1600;
    staticFilter.Q.value = 0.6;
    this.staticFilter = staticFilter;

    const staticGain = ctx.createGain();
    staticGain.gain.value = 0;
    this.staticGain = staticGain;

    noiseSource.connect(staticFilter);
    staticFilter.connect(staticGain);
    staticGain.connect(analyser);
    noiseSource.start();

    // Subtle carrier heterodyne beat whistle
    const hetOsc = ctx.createOscillator();
    hetOsc.type = 'sine';
    hetOsc.frequency.value = 900;
    const hetGain = ctx.createGain();
    hetGain.gain.value = 0;
    hetOsc.connect(hetGain);
    hetGain.connect(analyser);
    hetOsc.start();
    this.heterodyneOsc = hetOsc;
    this.heterodyneGain = hetGain;

    // Offline CW Beacon tone oscillator
    const beaconOsc = ctx.createOscillator();
    beaconOsc.type = 'sine';
    beaconOsc.frequency.value = 800;
    const beaconGain = ctx.createGain();
    beaconGain.gain.value = 0;
    beaconOsc.connect(beaconGain);
    beaconGain.connect(demodFilter);
    beaconOsc.start();
    this.beaconOsc = beaconOsc;
    this.beaconGain = beaconGain;

    // Proxy audio element (CORS-enabled via /api/stream/:id for true FFT spectrum)
    const proxyAudio = new Audio();
    proxyAudio.crossOrigin = 'anonymous';
    proxyAudio.preload = 'none';
    this.proxyAudio = proxyAudio;

    const proxySource = ctx.createMediaElementSource(proxyAudio);
    proxySource.connect(signalGain);
    this.proxySource = proxySource;

    // Direct audio fallback element (no CORS constraint)
    const directAudio = new Audio();
    directAudio.preload = 'none';
    this.directAudio = directAudio;

    // Offline clip playback element (same-origin Blob URL routed through FFT analyser)
    const clipAudio = new Audio();
    clipAudio.preload = 'auto';
    this.clipAudio = clipAudio;
    const clipSource = ctx.createMediaElementSource(clipAudio);
    clipSource.connect(signalGain);
    this.clipSource = clipSource;

    this.applyModulationFilter();
  }

  async powerOn(): Promise<void> {
    this.ensureGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.isPoweredOn = true;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.directAudio) {
      this.directAudio.volume = this.volume;
    }
  }

  powerOff() {
    this.isPoweredOn = false;
    this.stopOfflineClip();
    this.stopCurrentStation();
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.signalGain?.gain.setTargetAtTime(0, now, 0.02);
      this.staticGain?.gain.setTargetAtTime(0, now, 0.02);
      this.heterodyneGain?.gain.setTargetAtTime(0, now, 0.02);
      this.masterGain?.gain.setTargetAtTime(0, now, 0.02);
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
    this.onStatus?.('idle', 'none');
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.isPoweredOn && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.directAudio) {
      this.directAudio.volume = this.volume;
    }
  }

  setStaticEnabled(enabled: boolean) {
    this.staticMixEnabled = enabled;
  }

  setModulation(mode: ModulationMode) {
    this.modulation = mode;
    this.applyModulationFilter();
  }

  private applyModulationFilter() {
    if (!this.demodFilter || !this.staticFilter || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.modulation === 'WFM') {
      this.demodFilter.type = 'lowpass';
      this.demodFilter.frequency.setTargetAtTime(16000, now, 0.05);
      this.demodFilter.Q.setTargetAtTime(0.7, now, 0.05);
      this.staticFilter.frequency.setTargetAtTime(2200, now, 0.05);
      this.staticFilter.Q.setTargetAtTime(0.45, now, 0.05);
    } else if (this.modulation === 'AM') {
      this.demodFilter.type = 'bandpass';
      this.demodFilter.frequency.setTargetAtTime(1750, now, 0.05);
      this.demodFilter.Q.setTargetAtTime(0.9, now, 0.05);
      this.staticFilter.frequency.setTargetAtTime(1400, now, 0.05);
      this.staticFilter.Q.setTargetAtTime(0.85, now, 0.05);
    } else {
      this.demodFilter.type = 'bandpass';
      this.demodFilter.frequency.setTargetAtTime(1350, now, 0.05);
      this.demodFilter.Q.setTargetAtTime(1.4, now, 0.05);
      this.staticFilter.frequency.setTargetAtTime(1150, now, 0.05);
      this.staticFilter.Q.setTargetAtTime(1.15, now, 0.05);
    }
  }

  updateSignalPhysics(telemetry: SignalTelemetry, captureRadius: number) {
    if (!this.ctx || !this.isPoweredOn) return;
    const now = this.ctx.currentTime;

    // When playing a saved offline clip, keep clean playback audio
    if (this.isPlayingClip) {
      this.signalGain?.gain.setTargetAtTime(1, now, 0.03);
      this.staticGain?.gain.setTargetAtTime(0, now, 0.03);
      this.heterodyneGain?.gain.setTargetAtTime(0, now, 0.03);
      return;
    }

    if (telemetry.isSquelched) {
      this.staticGain?.gain.setTargetAtTime(0, now, 0.04);
      this.signalGain?.gain.setTargetAtTime(0, now, 0.04);
      this.heterodyneGain?.gain.setTargetAtTime(0, now, 0.04);
      if (this.directAudio) this.directAudio.volume = 0;
      return;
    }

    const ratio = telemetry.nearestStation
      ? Math.min(1, telemetry.distanceFreq / captureRadius)
      : 1;

    const signalMix = telemetry.isLocked ? Math.max(0.25, 1 - ratio * 0.9) : 0;
    const staticMix = this.staticMixEnabled
      ? telemetry.isLocked
        ? Math.max(0.02, ratio * 0.22)
        : 0.28
      : 0;

    let hetLevel = 0;
    let hetFreq = 850;
    if (
      this.staticMixEnabled &&
      telemetry.nearestStation &&
      telemetry.distanceFreq > captureRadius * 0.12 &&
      telemetry.distanceFreq < captureRadius * 1.15
    ) {
      hetLevel = 0.018 * (1 - telemetry.distanceFreq / (captureRadius * 1.2));
      hetFreq = 320 + (telemetry.distanceFreq / captureRadius) * 1850;
    }

    this.signalGain?.gain.setTargetAtTime(signalMix, now, 0.05);
    this.staticGain?.gain.setTargetAtTime(staticMix, now, 0.05);
    this.heterodyneOsc?.frequency.setTargetAtTime(hetFreq, now, 0.04);
    this.heterodyneGain?.gain.setTargetAtTime(hetLevel, now, 0.04);

    if (this.directAudio && this.activeSourceMode === 'direct') {
      this.directAudio.volume = this.volume * signalMix;
    }
  }

  private startOfflineBeacon() {
    this.stopOfflineBeacon();
    if (!this.ctx || !this.beaconGain || !this.beaconOsc || !this.isPoweredOn) return;

    this.activeSourceMode = 'beacon';
    this.onStatus?.('offline-beacon', 'beacon');

    // Emit realistic 1 Hz CW time-marker pulse every second
    let step = 0;
    const triggerPulse = () => {
      if (!this.ctx || !this.beaconGain || !this.beaconOsc || !this.isPoweredOn) return;
      const now = this.ctx.currentTime;
      // Every 5th beat, give a slightly higher station identification tone
      const freq = step % 5 === 0 ? 1000 : 750;
      const dur = step % 5 === 0 ? 0.12 : 0.05;
      this.beaconOsc.frequency.setValueAtTime(freq, now);
      this.beaconGain.gain.cancelScheduledValues(now);
      this.beaconGain.gain.setValueAtTime(0.0001, now);
      this.beaconGain.gain.linearRampToValueAtTime(0.09, now + 0.008);
      this.beaconGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      step++;
    };

    triggerPulse();
    this.beaconTimer = window.setInterval(triggerPulse, 1000);
  }

  private stopOfflineBeacon() {
    if (this.beaconTimer) {
      window.clearInterval(this.beaconTimer);
      this.beaconTimer = null;
    }
    if (this.beaconGain && this.ctx) {
      this.beaconGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  private scheduleReconnect(station: RadioStation) {
    if (!this.isPoweredOn || !this.isOnline || this.isPlayingClip) return;
    if (this.activeStation?.id !== station.id) return;

    if (this.reconnectAttempts >= 4) {
      this.onStatus?.('error', 'none');
      return;
    }

    const delayMs = Math.min(8000, 1800 * Math.pow(2, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.onStatus?.('reconnecting', 'none');

    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
    }

    this.reconnectTimer = window.setTimeout(() => {
      if (!this.isPoweredOn || !this.isOnline || this.activeStation?.id !== station.id) return;
      const retryStation = station;
      this.activeStation = null;
      this.tuneStation(retryStation, true);
    }, delayMs);
  }

  async tuneStation(station: RadioStation | null, isRetry = false) {
    if (this.isPlayingClip) return;

    if (!this.isPoweredOn) {
      if (!station) {
        this.stopCurrentStation();
      }
      return;
    }

    if (!station) {
      this.stopCurrentStation();
      this.onStatus?.('idle', 'none');
      return;
    }

    if (!isRetry && this.activeStation?.id === station.id) {
      return;
    }

    this.stopCurrentStation();
    this.activeStation = station;

    if (!isRetry) {
      this.reconnectAttempts = 0;
    }

    if (!this.isOnline) {
      this.startOfflineBeacon();
      return;
    }

    this.onStatus?.(isRetry ? 'reconnecting' : 'connecting', 'proxy');

    const proxyAudio = this.proxyAudio;
    const directAudio = this.directAudio;
    if (!proxyAudio || !directAudio) return;

    const targetId = station.id;

    const clearWatchdogs = () => {
      if (this.fallbackTimer) {
        window.clearTimeout(this.fallbackTimer);
        this.fallbackTimer = null;
      }
      if (this.stallTimer) {
        window.clearTimeout(this.stallTimer);
        this.stallTimer = null;
      }
    };

    const switchToDirectFallback = () => {
      if (this.activeStation?.id !== targetId || !this.isPoweredOn || this.isPlayingClip) return;
      clearWatchdogs();
      if (!this.isOnline) {
        this.startOfflineBeacon();
        return;
      }

      proxyAudio.pause();
      proxyAudio.removeAttribute('src');
      proxyAudio.load();

      this.activeSourceMode = 'direct';
      directAudio.onplaying = () => {
        if (!this.isPoweredOn || this.activeStation?.id !== targetId) return;
        this.reconnectAttempts = 0;
        clearWatchdogs();
        this.onStatus?.('fallback', 'direct');
      };
      directAudio.onerror = () => {
        if (this.isPoweredOn && this.activeStation?.id === targetId) {
          this.scheduleReconnect(station);
        }
      };
      directAudio.onstalled = () => {
        if (this.isPoweredOn && this.activeStation?.id === targetId && !this.stallTimer) {
          this.stallTimer = window.setTimeout(() => {
            this.scheduleReconnect(station);
          }, 7000);
        }
      };

      directAudio.src = station.streamUrl;
      directAudio.volume = this.volume;
      directAudio.play().catch(() => {
        if (this.isPoweredOn) {
          this.scheduleReconnect(station);
        }
      });
    };

    const isNativeApp =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'capacitor:' ||
        Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()));

    if (isNativeApp || !station.proxyUrl || station.proxyUrl === station.streamUrl) {
      switchToDirectFallback();
      return;
    }

    this.fallbackTimer = window.setTimeout(() => {
      if (this.isPoweredOn && this.activeStation?.id === targetId && this.activeSourceMode !== 'proxy') {
        switchToDirectFallback();
      }
    }, 5500);

    proxyAudio.onplaying = () => {
      if (!this.isPoweredOn || this.activeStation?.id !== targetId) return;
      clearWatchdogs();
      this.reconnectAttempts = 0;
      this.activeSourceMode = 'proxy';
      this.onStatus?.('live', 'proxy');
    };

    proxyAudio.onstalled = () => {
      if (this.isPoweredOn && this.activeStation?.id === targetId && !this.stallTimer) {
        this.stallTimer = window.setTimeout(() => {
          this.scheduleReconnect(station);
        }, 7000);
      }
    };

    proxyAudio.onerror = () => {
      if (this.isPoweredOn) {
        switchToDirectFallback();
      }
    };

    proxyAudio.src = station.proxyUrl;
    proxyAudio.play().catch(() => {
      if (this.isPoweredOn) {
        switchToDirectFallback();
      }
    });
  }

  private stopStreamElements() {
    if (this.fallbackTimer) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.stallTimer) {
      window.clearTimeout(this.stallTimer);
      this.stallTimer = null;
    }
    if (this.proxyAudio) {
      this.proxyAudio.onplaying = null;
      this.proxyAudio.onstalled = null;
      this.proxyAudio.onerror = null;
      this.proxyAudio.pause();
      this.proxyAudio.removeAttribute('src');
      this.proxyAudio.load();
    }
    if (this.directAudio) {
      this.directAudio.onplaying = null;
      this.directAudio.onstalled = null;
      this.directAudio.onerror = null;
      this.directAudio.pause();
      this.directAudio.removeAttribute('src');
      this.directAudio.load();
    }
  }

  stopCurrentStation() {
    this.activeStation = null;
    this.activeSourceMode = 'none';
    this.stopOfflineBeacon();
    this.stopStreamElements();
  }

  // Offline Clip Recording
  startRecording(): boolean {
    this.ensureGraph();
    if (!this.recordDest || typeof MediaRecorder === 'undefined') return false;
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') return false;

    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    this.recordedChunks = [];
    this.recordStartedAt = Date.now();
    const recorder = mimeType
      ? new MediaRecorder(this.recordDest.stream, { mimeType })
      : new MediaRecorder(this.recordDest.stream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.recordedChunks.push(ev.data);
      }
    };

    recorder.start(250);
    this.mediaRecorder = recorder;
    return true;
  }

  stopRecording(): Promise<{ blob: Blob; durationSec: number; mimeType: string } | null> {
    const recorder = this.mediaRecorder;
    if (!recorder || recorder.state === 'inactive') {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.recordedChunks, { type: mimeType });
        const durationSec = Math.max(1, Math.round((Date.now() - this.recordStartedAt) / 1000));
        this.recordedChunks = [];
        this.mediaRecorder = null;
        resolve(blob.size > 0 ? { blob, durationSec, mimeType } : null);
      };
      recorder.stop();
    });
  }

  async playOfflineClip(blob: Blob, onEnded?: () => void): Promise<void> {
    await this.powerOn();
    this.stopOfflineClip();
    this.stopCurrentStation();

    const clipAudio = this.clipAudio;
    if (!clipAudio) return;

    const url = URL.createObjectURL(blob);
    this.clipObjectUrl = url;
    this.isPlayingClip = true;
    this.activeSourceMode = 'clip';
    this.onStatus?.('offline-clip', 'clip');

    clipAudio.onended = () => {
      this.stopOfflineClip();
      onEnded?.();
    };
    clipAudio.src = url;
    await clipAudio.play();
  }

  stopOfflineClip() {
    this.isPlayingClip = false;
    if (this.clipAudio) {
      this.clipAudio.onended = null;
      this.clipAudio.pause();
      this.clipAudio.removeAttribute('src');
      this.clipAudio.load();
    }
    if (this.clipObjectUrl) {
      URL.revokeObjectURL(this.clipObjectUrl);
      this.clipObjectUrl = null;
    }
    if (this.activeSourceMode === 'clip') {
      this.activeSourceMode = 'none';
      this.onStatus?.('idle', 'none');
    }
  }

  getFrequencyBytes(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPoweredOn) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  getTimeDomainBytes(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPoweredOn) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  dispose() {
    this.stopOfflineClip();
    this.stopCurrentStation();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
