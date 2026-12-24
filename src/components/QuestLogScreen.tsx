import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Clock,
  Heart,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { DailyClockState, PlayerStatsEntity, QuestDraft, QuestEntity } from '../types';
import { isQuestLate } from '../hooks/useSystemStore';
import { downloadQuestIcs } from '../utils/icsExport';
import { QuestModal } from './QuestModal';

interface QuestLogScreenProps {
  quests: QuestEntity[];
  stats: PlayerStatsEntity;
  dailyClock: DailyClockState;
  draft: QuestDraft;
  onDraftChange: (draft: QuestDraft) => void;
  onResetDraft: () => void;
  onAddQuest: (payload: {
    title: string;
    category: string;
    rank: QuestEntity['rank'];
    cue: string;
    action: string;
    fullGoal: string;
    statType: QuestEntity['statType'];
    scheduledTime: string;
    scheduledDate: string;
    repeatDays: string;
    xpReward: number;
    goldReward: number;
    statGain: number;
  }) => void;
  onUpdateQuest: (quest: QuestEntity) => void;
  onCompleteQuest: (quest: QuestEntity) => void;
  onUncompleteQuest: (quest: QuestEntity) => void;
  onDeleteQuest: (id: number) => void;
  onClearPenalty: () => void;
  onCalendarDownloaded: (title: string) => void;
}

const RANK_TEXT_CLASS: Record<QuestEntity['rank'], string> = {
  'S-Rank': 'text-amber-600 dark:text-amber-400',
  'A-Rank': 'text-violet-600 dark:text-violet-400',
  'B-Rank': 'text-cyan-600 dark:text-cyan-400',
  'C-Rank': 'text-emerald-600 dark:text-emerald-400',
  'D-Rank': 'text-slate-600 dark:text-slate-300',
  'E-Rank': 'text-ink-subtle',
};

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function QuestLogScreen({
  quests,
  stats,
  dailyClock,
  draft,
  onDraftChange,
  onResetDraft,
  onAddQuest,
  onUpdateQuest,
  onCompleteQuest,
  onUncompleteQuest,
  onDeleteQuest,
  onClearPenalty,
  onCalendarDownloaded,
}: QuestLogScreenProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<QuestEntity | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  // Strict exact-date filtering per spec: only quests whose exact scheduledDate equals today
  const todayQuests = useMemo(() => {
    if (dailyClock.isPastDailyCutoff) return [];
    return quests.filter((q) => q.scheduledDate === dailyClock.todayDate);
  }, [quests, dailyClock.isPastDailyCutoff, dailyClock.todayDate]);

  const visibleQuests = useMemo(() => {
    if (filter === 'active') return todayQuests.filter((q) => !q.isCompleted);
    if (filter === 'done') return todayQuests.filter((q) => q.isCompleted);
    return todayQuests;
  }, [todayQuests, filter]);

  const totalQuests = todayQuests.length;
  const completedCount = todayQuests.filter((q) => q.isCompleted).length;
  const progressPercent = totalQuests > 0 ? Math.round((completedCount / totalQuests) * 100) : 0;
  const xpPercent = stats.maxXp > 0 ? Math.min(100, Math.round((stats.currentXp / stats.maxXp) * 100)) : 0;
  const isPassingThreshold = progressPercent >= stats.dailyThresholdPercent;

  const timerTone =
    dailyClock.isPastDailyCutoff || dailyClock.secondsUntilCutoff <= 1800
      ? 'text-rose-600 dark:text-rose-400'
      : dailyClock.secondsUntilCutoff <= 7200
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-cyan-600 dark:text-cyan-400';

  const handleOpenCreate = () => {
    setEditingQuest(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (quest: QuestEntity) => {
    setEditingQuest(quest);
    setModalOpen(true);
  };

  const handleSaveModal = (payload: Parameters<typeof onAddQuest>[0] & { id?: number }) => {
    if (payload.id && editingQuest) {
      onUpdateQuest({ ...editingQuest, ...payload, id: editingQuest.id });
    } else {
      onAddQuest(payload);
    }
  };

  const handleDownloadIcs = (quest: QuestEntity) => {
    downloadQuestIcs(quest, stats.playerName, stats.playerEmail);
    onCalendarDownloaded(quest.title);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-subtle">
              <span className="text-amber-600 dark:text-amber-400 font-semibold">{stats.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{dailyClock.todayDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-300">{stats.gold} Gold</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Level {stats.level} Daily Quests
            </h1>
            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-1" aria-label={`${stats.focusTokens} of ${stats.maxFocusTokens} focus hearts`}>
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
              <span className="text-xs text-ink-subtle font-mono tabular-nums">
                {stats.focusTokens}/{stats.maxFocusTokens} focus hearts
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 lg:gap-8 lg:text-right border-t lg:border-t-0 border-line pt-4 lg:pt-0">
            <div>
              <p className="text-xs text-ink-subtle mb-1">11:59 PM cutoff</p>
              <p className={`font-mono text-xl font-semibold tabular-nums ${timerTone}`}>
                {dailyClock.isPastDailyCutoff ? '00:00:00' : formatCountdown(dailyClock.secondsUntilCutoff)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-subtle mb-1">Discipline threshold</p>
              <p className={`font-mono text-xl font-semibold tabular-nums ${isPassingThreshold ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {progressPercent}% <span className="text-xs font-normal text-ink-subtle">/ {stats.dailyThresholdPercent}%</span>
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-ink-subtle mb-1">Quests status</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-ink">
                {dailyClock.isPastDailyCutoff ? 'CLOSED' : `${completedCount} / ${totalQuests}`}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-5 border-t border-line">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-ink-subtle">Experience to Level {stats.level + 1}</span>
              <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-300">
                {stats.currentXp} / {stats.maxXp} XP
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
              <div
                className="h-full rounded-full bg-cyan-500 dark:bg-cyan-400 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-ink-subtle">Daily quest completion</span>
              <span className={`font-mono tabular-nums ${isPassingThreshold ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink-muted'}`}>
                {dailyClock.isPastDailyCutoff ? 'Day closed' : `${progressPercent}%`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isPassingThreshold ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {stats.isPenaltyActive && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/40 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-rose-700 dark:text-rose-300">Penalty zone active</h2>
              <p className="text-sm text-ink-muted mt-0.5">
                {stats.penaltyReason || 'Focus hearts depleted'}. Reward redemptions remain locked until cleared.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearPenalty}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
          >
            Clear penalty
          </button>
        </div>
      )}

      {!dailyClock.isPastDailyCutoff && totalQuests > 0 && !isPassingThreshold && (
        <p className="text-sm text-amber-700 dark:text-amber-300/90 flex items-center gap-2 px-1">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            Below the {stats.dailyThresholdPercent}% daily threshold. Finish quests before 11:59 PM to avoid penalty (-50 Gold, -1 heart).
          </span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-line">
          {(['all', 'active', 'done'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                filter === tab
                  ? 'bg-surface-elevated text-ink'
                  : 'text-ink-subtle hover:text-ink'
              }`}
            >
              {tab === 'all' ? `All (${totalQuests})` : tab === 'active' ? `Active (${totalQuests - completedCount})` : `Cleared (${completedCount})`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New quest</span>
        </button>
      </div>

      {dailyClock.isPastDailyCutoff ? (
        <div className="rounded-2xl bg-surface border border-line p-10 text-center space-y-2">
          <h2 className="text-lg font-semibold text-ink">Day closed at 11:59 PM</h2>
          <p className="text-sm text-ink-subtle max-w-md mx-auto">
            Today&apos;s quests ({dailyClock.todayDate}) have been locked into the Reminders calendar. Tomorrow&apos;s schedule opens at 12:00 AM.
          </p>
        </div>
      ) : visibleQuests.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-line p-10 text-center space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-ink">
              {totalQuests === 0 ? 'No active quests for today' : 'No quests match this filter'}
            </h2>
            <p className="text-sm text-ink-subtle max-w-md mx-auto">
              {totalQuests === 0
                ? 'Create your first quest dated today with an If-Then cue and a 2-minute micro action.'
                : 'Switch filters above or add a new quest for today.'}
            </p>
          </div>
          {totalQuests === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              <span>Create first quest</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleQuests.map((quest) => {
            const done = quest.isCompleted;
            const late = !done && isQuestLate(quest, dailyClock.todayDate);
            return (
              <article
                key={quest.id}
                className={`rounded-2xl border p-5 flex flex-col gap-4 transition-colors ${
                  done
                    ? 'bg-surface/60 border-line opacity-80'
                    : 'bg-surface border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-subtle mb-1">
                      <span className={`font-semibold ${RANK_TEXT_CLASS[quest.rank]}`}>{quest.rank}</span>
                      <span aria-hidden="true">·</span>
                      <span>{quest.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-mono tabular-nums ${late ? 'text-rose-600 dark:text-rose-400' : 'text-cyan-600 dark:text-cyan-300'}`}>
                        {quest.scheduledTime}{late ? ' (late)' : ''}
                      </span>
                    </div>
                    <h3
                      className={`text-base font-semibold leading-snug ${
                        done ? 'text-ink-subtle line-through' : 'text-ink'
                      }`}
                    >
                      {quest.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(quest)}
                      title="Download calendar invite (.ics)"
                      aria-label={`Download calendar invite for ${quest.title}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-amber-600 dark:hover:text-amber-300 hover:bg-surface-elevated transition-colors"
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(quest)}
                      title="Edit quest"
                      aria-label={`Edit ${quest.title}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-surface-elevated transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuest(quest.id)}
                      title="Delete quest"
                      aria-label={`Delete ${quest.title}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-rose-500 hover:bg-surface-elevated transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <dl className="space-y-1.5 text-sm border-t border-line pt-3">
                  <div className="flex gap-2">
                    <dt className="text-ink-subtle shrink-0">If cue:</dt>
                    <dd className="text-ink-muted">{quest.cue}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-ink-subtle shrink-0">2-min step:</dt>
                    <dd className="text-cyan-700 dark:text-cyan-300 font-medium">{quest.action}</dd>
                  </div>
                </dl>

                <div className="mt-auto pt-3 border-t border-line flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono tabular-nums">
                    <span className="text-cyan-600 dark:text-cyan-300">
                      +{late ? Math.max(15, Math.round(quest.xpReward * 0.6)) : quest.xpReward} XP
                    </span>
                    <span className="text-ink-subtle" aria-hidden="true">·</span>
                    <span className="text-amber-600 dark:text-amber-300">+{quest.goldReward} Gold</span>
                    <span className="text-ink-subtle" aria-hidden="true">·</span>
                    <span className="text-emerald-600 dark:text-emerald-300">+{quest.statGain} {quest.statType}</span>
                  </div>

                  {!done ? (
                    <button
                      type="button"
                      onClick={() => onCompleteQuest(quest)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUncompleteQuest(quest)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-xs font-medium hover:bg-cyan-500/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Undo</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <QuestModal
        open={modalOpen}
        mode={editingQuest ? 'edit' : 'create'}
        defaultDate={dailyClock.todayDate}
        initialQuest={editingQuest}
        draft={draft}
        onDraftChange={onDraftChange}
        onResetDraft={onResetDraft}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveModal}
      />
    </div>
  );
}
