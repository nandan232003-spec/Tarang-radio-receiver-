import { ArrowLeft, Download, Play, Square, Trash2 } from 'lucide-react';
import type { OfflineClip } from '../utils/offlineStore';

interface OfflineVaultPageProps {
  offlineClips: OfflineClip[];
  playingClipId: string | null;
  isOnline: boolean;
  onPlayClip: (clip: OfflineClip) => void;
  onStopClip: () => void;
  onDeleteClip: (id: string) => void;
  onBackToTuner: () => void;
}

export function OfflineVaultPage({
  offlineClips,
  playingClipId,
  isOnline,
  onPlayClip,
  onStopClip,
  onDeleteClip,
  onBackToTuner,
}: OfflineVaultPageProps) {
  const handleDownloadClip = (clip: OfflineClip) => {
    const ext = clip.mimeType.includes('ogg') ? 'ogg' : 'webm';
    const url = URL.createObjectURL(clip.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${clip.stationName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${clip.frequency}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            Offline Audio Vault
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {offlineClips.length} recorded broadcast clip{offlineClips.length === 1 ? '' : 's'} saved on this device ·{' '}
            {isOnline ? 'Live sync ready' : 'Offline playback active'}.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTuner}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Tuner</span>
        </button>
      </div>

      {/* Offline Clips List */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 sm:p-5">
        {offlineClips.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm text-slate-300">No offline radio recordings saved yet.</p>
            <p className="text-xs text-slate-400">
              Turn the receiver on and click Rec in the Tuner console to capture any broadcast for offline playback.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {offlineClips.map((clip) => {
              const isPlaying = playingClipId === clip.id;
              return (
                <div
                  key={clip.id}
                  className={`p-3.5 rounded border flex items-center justify-between gap-3 ${
                    isPlaying
                      ? 'bg-cyan-500/10 border-cyan-500/50'
                      : 'bg-[#07090E] border-slate-800'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs text-cyan-400 tabular-nums">
                      {clip.frequency.toFixed(clip.unit === 'kHz' ? 0 : 2)} {clip.unit}{' '}
                      <span aria-hidden="true">·</span> {clip.durationSec}s
                    </div>
                    <div className="text-sm font-medium text-slate-100 truncate">
                      {clip.stationName}
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(clip.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => (isPlaying ? onStopClip() : onPlayClip(clip))}
                      aria-label={isPlaying ? `Stop ${clip.stationName}` : `Play ${clip.stationName}`}
                      className="h-8 w-8 flex items-center justify-center rounded bg-slate-800 text-cyan-300 hover:bg-slate-700 transition-colors"
                    >
                      {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadClip(clip)}
                      aria-label={`Download ${clip.stationName}`}
                      className="h-8 w-8 flex items-center justify-center rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClip(clip.id)}
                      aria-label={`Delete ${clip.stationName}`}
                      className="h-8 w-8 flex items-center justify-center rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
