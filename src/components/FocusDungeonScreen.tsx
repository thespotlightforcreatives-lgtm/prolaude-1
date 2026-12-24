import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Heart,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { DungeonActivity, PlayerStatsEntity } from '../types';
import { WHITE_NOISE_TRACKS } from '../data/constants';
import { focusAudioEngine } from '../utils/audioEngine';

interface FocusDungeonScreenProps {
  stats: PlayerStatsEntity;
  activities: DungeonActivity[];
  pendingFocusSession: { title: string; mins: number; nonce: number } | null;
  onConsumePendingFocus: () => void;
  onDepleteHeart: (reason: string) => void;
  onClearPenalty: () => void;
  onAddActivity: (title: string) => void;
  onToggleActivity: (id: number) => void;
  onDeleteActivity: (id: number) => void;
  onSelectTrack: (trackTitle: string) => void;
  onSessionCompleted: () => void;
}

const PRESET_MINUTES = [10, 25, 45, 60];

function formatTimer(totalSecs: number): string {
  const safe = Math.max(0, totalSecs);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusDungeonScreen({
  stats,
  activities,
  pendingFocusSession,
  onConsumePendingFocus,
  onDepleteHeart,
  onClearPenalty,
  onAddActivity,
  onToggleActivity,
  onDeleteActivity,
  onSelectTrack,
  onSessionCompleted,
}: FocusDungeonScreenProps) {
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [activeLabel, setActiveLabel] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customMinsInput, setCustomMinsInput] = useState('30');
  const [newActivity, setNewActivity] = useState('');

  const [penaltySeconds, setPenaltySeconds] = useState(10 * 60);
  const [isAudioPlaying, setIsAudioPlaying] = useState(() => focusAudioEngine.getIsPlaying());
  const [volume, setVolume] = useState(0.35);

  const activeTrack =
    WHITE_NOISE_TRACKS.find((t) => t.id === stats.preferredWhiteNoise) ?? WHITE_NOISE_TRACKS[0];

  useEffect(() => {
    if (!pendingFocusSession) return;
    const safeMins = Math.max(1, Math.min(300, pendingFocusSession.mins));
    setTotalSeconds(safeMins * 60);
    setSecondsRemaining(safeMins * 60);
    setActiveLabel(pendingFocusSession.title);
    setIsRunning(true);
    onConsumePendingFocus();
  }, [pendingFocusSession, onConsumePendingFocus]);

  useEffect(() => {
    if (!isRunning || stats.isPenaltyActive) return;
    if (secondsRemaining <= 0) {
      setIsRunning(false);
      onSessionCompleted();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, secondsRemaining, stats.isPenaltyActive, onSessionCompleted]);

  useEffect(() => {
    if (!stats.isPenaltyActive) {
      setPenaltySeconds(10 * 60);
      return;
    }
    const computeRemaining = () => {
      if (stats.penaltyEndTime > Date.now()) {
        return Math.ceil((stats.penaltyEndTime - Date.now()) / 1000);
      }
      return 0;
    };
    setPenaltySeconds(computeRemaining() || 10 * 60);
    const id = window.setInterval(() => {
      setPenaltySeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stats.isPenaltyActive, stats.penaltyEndTime]);

  useEffect(() => {
    return () => {
      focusAudioEngine.stop();
    };
  }, []);

  const toggleAudio = () => {
    if (isAudioPlaying) {
      focusAudioEngine.stop();
      setIsAudioPlaying(false);
    } else {
      focusAudioEngine.start(activeTrack.mode, volume);
      setIsAudioPlaying(true);
    }
  };

  const handleTrackChange = (trackId: string) => {
    onSelectTrack(trackId);
    const nextTrack = WHITE_NOISE_TRACKS.find((t) => t.id === trackId);
    if (nextTrack && isAudioPlaying) {
      focusAudioEngine.start(nextTrack.mode, volume);
    }
  };

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(nextVolume);
    focusAudioEngine.setVolume(nextVolume);
  };

  const handleApplyCustomTimer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(customMinsInput, 10);
    const safeMins = Number.isNaN(parsed) ? 25 : Math.max(1, Math.min(300, parsed));
    setTotalSeconds(safeMins * 60);
    setSecondsRemaining(safeMins * 60);
    setIsRunning(false);
    setCustomModalOpen(false);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActivity.trim()) return;
    onAddActivity(newActivity.trim());
    setNewActivity('');
  };

  const ringRadius = 104;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const elapsedFraction = totalSeconds > 0 ? 1 - secondsRemaining / totalSeconds : 0;
  const strokeDashoffset = ringCircumference * (1 - elapsedFraction);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            {stats.isPenaltyActive ? 'Penalty Zone' : 'Focus Dungeon'}
          </h1>
          <p className="text-sm text-ink-subtle mt-0.5">
            {stats.isPenaltyActive
              ? 'Complete the detox timer to restore 3 focus hearts.'
              : 'Lock into uninterrupted focus with ambient sound waves.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1" aria-label={`${stats.focusTokens} of ${stats.maxFocusTokens} hearts`}>
            {Array.from({ length: stats.maxFocusTokens }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < stats.focusTokens
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-mono tabular-nums text-ink-subtle">
            {stats.focusTokens}/{stats.maxFocusTokens}
          </span>
        </div>
      </div>

      {stats.isPenaltyActive ? (
        <section className="rounded-2xl bg-rose-500/10 border border-rose-500/40 p-8 sm:p-10 text-center space-y-5 max-w-2xl mx-auto">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-rose-700 dark:text-rose-300">Penalty mission active</h2>
            <p className="text-sm text-ink-muted">
              Reason: {stats.penaltyReason || 'Focus hearts depleted'}
            </p>
          </div>
          <p className="font-mono text-5xl sm:text-6xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatTimer(penaltySeconds)}
          </p>
          <p className="text-xs text-ink-subtle">Mandatory detox / breathing recovery timer</p>
          <button
            type="button"
            onClick={onClearPenalty}
            className="px-6 py-3 min-h-[48px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-500 transition-colors"
          >
            {penaltySeconds === 0 ? 'Claim freedom & restore 3 hearts' : 'Clear penalty mission now'}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 rounded-2xl bg-surface border border-line p-6 sm:p-8 flex flex-col items-center gap-6">
            {activeLabel && (
              <p className="text-sm text-cyan-600 dark:text-cyan-300 font-medium text-center">{activeLabel}</p>
            )}

            <div className="relative w-60 h-60 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
                <circle
                  cx="120"
                  cy="120"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="8"
                />
                <circle
                  cx="120"
                  cy="120"
                  r={ringRadius}
                  fill="none"
                  stroke={isRunning ? '#06B6D4' : '#64748B'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-5xl font-bold tabular-nums text-ink">
                  {formatTimer(secondsRemaining)}
                </span>
                <span className="text-xs text-ink-subtle mt-2">
                  {isRunning ? 'Focus locked' : secondsRemaining === 0 ? 'Session finished' : 'Ready to start'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {PRESET_MINUTES.map((mins) => {
                const selected = totalSeconds === mins * 60;
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={isRunning}
                    onClick={() => {
                      setTotalSeconds(mins * 60);
                      setSecondsRemaining(mins * 60);
                      setActiveLabel('');
                    }}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-mono tabular-nums font-medium border transition-colors disabled:opacity-50 ${
                      selected
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                        : 'bg-canvas border-line text-ink-muted hover:border-line-strong'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
              <button
                type="button"
                disabled={isRunning}
                onClick={() => setCustomModalOpen(true)}
                className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 transition-colors disabled:opacity-50"
              >
                Custom
              </button>
            </div>

            <div className="flex items-center gap-3 w-full max-w-sm">
              <button
                type="button"
                onClick={() => {
                  if (secondsRemaining === 0) setSecondsRemaining(totalSeconds);
                  setIsRunning((r) => !r);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 h-12 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 ${
                  isRunning
                    ? 'bg-amber-500 dark:bg-amber-400 text-slate-950'
                    : 'bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950'
                }`}
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isRunning ? 'Pause' : 'Start session'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsRemaining(totalSeconds);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 h-12 rounded-xl border border-line-strong text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDepleteHeart('Distraction defect / quit early')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline py-2 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Log distraction defect (-1 focus heart)</span>
            </button>
          </section>

          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-2xl bg-surface border border-line p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Focus audio waves</h2>
                  <p className="text-xs text-ink-subtle mt-0.5">{activeTrack.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={toggleAudio}
                  aria-label={isAudioPlaying ? 'Pause focus audio' : 'Play focus audio'}
                  className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center border transition-colors shrink-0 ${
                    isAudioPlaying
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                      : 'bg-canvas border-line-strong text-ink-muted hover:text-ink'
                  }`}
                >
                  {isAudioPlaying ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
              </div>

              <div className="space-y-2">
                <label htmlFor="track-select" className="block text-xs text-ink-subtle">
                  Ambient channel
                </label>
                <select
                  id="track-select"
                  value={activeTrack.id}
                  onChange={(e) => handleTrackChange(e.target.value)}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
                >
                  {WHITE_NOISE_TRACKS.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-ink-subtle shrink-0">Volume</span>
                <input
                  type="range"
                  min="0.05"
                  max="0.8"
                  step="0.01"
                  value={volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Audio volume"
                  className="w-full accent-cyan-500"
                />
                <span className="text-xs font-mono tabular-nums text-ink-muted w-9 text-right">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </section>

            <section className="rounded-2xl bg-surface border border-line p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Session activities</h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Check off micro goals while inside this focus session.
                </p>
              </div>

              <form onSubmit={handleAddActivity} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newActivity}
                  onChange={(e) => setNewActivity(e.target.value)}
                  placeholder="Add focus task..."
                  className="flex-1 rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Add session activity"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              {activities.length === 0 ? (
                <p className="text-xs text-ink-subtle py-3">
                  No activities added yet. Add a goal above for this session.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {activities.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleActivity(item.id)}
                        aria-label={`Mark ${item.title} ${item.isCompleted ? 'incomplete' : 'complete'}`}
                        className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                          item.isCompleted
                            ? 'bg-cyan-500 dark:bg-cyan-400 border-cyan-500 text-white dark:text-slate-950'
                            : 'border-line-strong hover:border-cyan-500'
                        }`}
                      >
                        {item.isCompleted && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          item.isCompleted ? 'text-ink-subtle line-through' : 'text-ink'
                        }`}
                      >
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-rose-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {customModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-timer-title"
        >
          <form
            onSubmit={handleApplyCustomTimer}
            className="w-full max-w-sm rounded-2xl bg-surface border border-line-strong p-6 space-y-4"
          >
            <h2 id="custom-timer-title" className="text-lg font-semibold text-ink">
              Custom timer duration
            </h2>
            <div>
              <label htmlFor="custom-mins" className="block text-xs text-ink-subtle mb-1.5">
                Duration in minutes (1–300)
              </label>
              <input
                id="custom-mins"
                type="number"
                min={1}
                max={300}
                value={customMinsInput}
                onChange={(e) => setCustomMinsInput(e.target.value)}
                className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-xl text-sm text-ink-muted hover:text-ink transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 min-h-[40px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Set timer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
