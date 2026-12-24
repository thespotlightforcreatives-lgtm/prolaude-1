import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { QuestDraft, QuestEntity, QuestRank, StatType } from '../types';
import {
  CATEGORY_STAT_MAP,
  QUEST_RANKS,
  RANK_REWARDS,
  STAT_OPTIONS,
  WEEK_DAYS_MON_FIRST,
} from '../data/constants';

interface QuestModalProps {
  open: boolean;
  mode: 'create' | 'edit' | 'preset';
  defaultDate: string;
  defaultLabel?: string;
  initialQuest?: QuestEntity | null;
  draft?: QuestDraft;
  onDraftChange?: (draft: QuestDraft) => void;
  onResetDraft?: () => void;
  onClose: () => void;
  onSave: (payload: {
    id?: number;
    title: string;
    category: string;
    rank: QuestRank;
    cue: string;
    action: string;
    fullGoal: string;
    statType: StatType;
    scheduledTime: string;
    scheduledDate: string;
    repeatDays: string;
    xpReward: number;
    goldReward: number;
    statGain: number;
  }) => void;
}

const CATEGORIES = Object.keys(CATEGORY_STAT_MAP);

export function QuestModal({
  open,
  mode,
  defaultDate,
  defaultLabel,
  initialQuest,
  draft,
  onDraftChange,
  onResetDraft,
  onClose,
  onSave,
}: QuestModalProps) {
  const [localTitle, setLocalTitle] = useState('');
  const [localCategory, setLocalCategory] = useState('Daily Discipline');
  const [localRank, setLocalRank] = useState<QuestRank>('E-Rank');
  const [localCue, setLocalCue] = useState('');
  const [localAction, setLocalAction] = useState('');
  const [localFullGoal, setLocalFullGoal] = useState('');
  const [localStatType, setLocalStatType] = useState<StatType>('VIT');
  const [localScheduledTime, setLocalScheduledTime] = useState('09:00');
  const [localScheduledDate, setLocalScheduledDate] = useState(defaultDate);
  const [localSelectedDays, setLocalSelectedDays] = useState<string[]>([]);
  const [error, setError] = useState('');

  const useDraft = mode === 'create' && Boolean(draft) && Boolean(onDraftChange);

  const title = useDraft ? draft!.title : localTitle;
  const category = useDraft ? draft!.category : localCategory;
  const rank = useDraft ? draft!.rank : localRank;
  const cue = useDraft ? draft!.cue : localCue;
  const action = useDraft ? draft!.action : localAction;
  const fullGoal = useDraft ? draft!.fullGoal : localFullGoal;
  const statType = useDraft ? draft!.statType : localStatType;
  const scheduledTime = useDraft ? draft!.scheduledTime : localScheduledTime;
  const scheduledDate = useDraft ? draft!.scheduledDate || defaultDate : localScheduledDate;
  const selectedDays = useDraft ? draft!.selectedDays : localSelectedDays;

  const patch = (updates: Partial<QuestDraft>) => {
    if (useDraft) {
      onDraftChange!({ ...draft!, ...updates });
    } else {
      if (updates.title !== undefined) setLocalTitle(updates.title);
      if (updates.category !== undefined) setLocalCategory(updates.category);
      if (updates.rank !== undefined) setLocalRank(updates.rank);
      if (updates.cue !== undefined) setLocalCue(updates.cue);
      if (updates.action !== undefined) setLocalAction(updates.action);
      if (updates.fullGoal !== undefined) setLocalFullGoal(updates.fullGoal);
      if (updates.statType !== undefined) setLocalStatType(updates.statType);
      if (updates.scheduledTime !== undefined) setLocalScheduledTime(updates.scheduledTime);
      if (updates.scheduledDate !== undefined) setLocalScheduledDate(updates.scheduledDate);
      if (updates.selectedDays !== undefined) setLocalSelectedDays(updates.selectedDays);
    }
  };

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialQuest) {
      setLocalTitle(initialQuest.title);
      setLocalCategory(initialQuest.category);
      setLocalRank(initialQuest.rank);
      setLocalCue(initialQuest.cue);
      setLocalAction(initialQuest.action);
      setLocalFullGoal(initialQuest.fullGoal);
      setLocalStatType(initialQuest.statType);
      setLocalScheduledTime(initialQuest.scheduledTime || '09:00');
      setLocalScheduledDate(initialQuest.scheduledDate || defaultDate);
      if (initialQuest.repeatDays === 'REST_OF_WEEK' || initialQuest.repeatDays === 'ALL') {
        setLocalSelectedDays([...WEEK_DAYS_MON_FIRST]);
      } else if (initialQuest.repeatDays) {
        setLocalSelectedDays(initialQuest.repeatDays.split(',').filter(Boolean));
      } else {
        setLocalSelectedDays([]);
      }
    } else if (mode === 'preset') {
      setLocalTitle('');
      setLocalCategory('Scheduled Preset');
      setLocalRank('E-Rank');
      setLocalCue('');
      setLocalAction('');
      setLocalFullGoal('');
      setLocalStatType('INT');
      setLocalScheduledTime('09:00');
      setLocalScheduledDate(defaultDate);
      setLocalSelectedDays([]);
    }
  }, [open, mode, initialQuest, defaultDate]);

  if (!open) return null;

  const isAllDays = selectedDays.length === 7;
  const rewardPreview = RANK_REWARDS[rank];

  const handleCategoryChange = (nextCat: string) => {
    const mappedStat = CATEGORY_STAT_MAP[nextCat];
    patch({
      category: nextCat,
      ...(mappedStat ? { statType: mappedStat } : {}),
    });
  };

  const toggleDay = (day: string) => {
    const next = selectedDays.includes(day)
      ? selectedDays.filter((d) => d !== day)
      : [...selectedDays, day];
    patch({ selectedDays: next });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a quest title.');
      return;
    }
    if (!cue.trim() || !action.trim()) {
      setError('Both an If-Then cue and a 2-minute micro action are required.');
      return;
    }

    const finalDate = scheduledDate || defaultDate;
    const finalTime = scheduledTime || '09:00';

    // Edit Quest Dialog prevents setting a deadline in the past
    if (mode === 'edit' && selectedDays.length === 0 && finalDate) {
      const [y, mo, d] = finalDate.split('-').map(Number);
      const [h, mi] = finalTime.split(':').map(Number);
      if (
        !Number.isNaN(y) &&
        !Number.isNaN(mo) &&
        !Number.isNaN(d) &&
        !Number.isNaN(h) &&
        !Number.isNaN(mi)
      ) {
        const deadline = new Date(y, mo - 1, d, h, mi, 0, 0);
        if (deadline.getTime() < Date.now() - 60 * 1000) {
          setError('Cannot set a quest deadline in the past.');
          return;
        }
      }
    }

    const repeatStr = isAllDays ? 'REST_OF_WEEK' : selectedDays.join(',');
    const useDate = selectedDays.length === 0 ? finalDate : '';

    onSave({
      id: initialQuest?.id,
      title: title.trim(),
      category,
      rank,
      cue: cue.trim(),
      action: action.trim(),
      fullGoal: fullGoal.trim() || title.trim(),
      statType,
      scheduledTime: finalTime,
      scheduledDate: useDate,
      repeatDays: repeatStr,
      xpReward: rewardPreview.xp,
      goldReward: rewardPreview.gold,
      statGain: rewardPreview.statGain,
    });
    if (useDraft && onResetDraft) {
      onResetDraft();
    }
    onClose();
  };

  const heading =
    mode === 'edit'
      ? 'Edit quest'
      : mode === 'preset'
      ? 'Schedule preset quest'
      : 'New daily quest';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-modal-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] flex flex-col bg-surface border border-line-strong rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 id="quest-modal-title" className="text-lg font-semibold text-ink">
              {heading}
            </h2>
            {defaultLabel && mode === 'preset' && (
              <p className="text-xs text-ink-subtle mt-0.5">Target date: {defaultLabel}</p>
            )}
            {useDraft && (
              <p className="text-xs text-ink-subtle mt-0.5">
                Draft auto-saved while typing.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-ink-subtle hover:text-ink hover:bg-surface-elevated transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div>
              <label htmlFor="q-title" className="block text-xs font-medium text-ink-muted mb-1.5">
                Quest title
              </label>
              <input
                id="q-title"
                type="text"
                value={title}
                onChange={(e) => patch({ title: e.target.value })}
                placeholder="e.g. Morning deep study sprint"
                className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-cue" className="block text-xs font-medium text-ink-muted mb-1.5">
                  If cue / trigger
                </label>
                <input
                  id="q-cue"
                  type="text"
                  value={cue}
                  onChange={(e) => patch({ cue: e.target.value })}
                  placeholder="When my 09:00 alarm rings"
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="q-action" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Then 2-minute micro action
                </label>
                <input
                  id="q-action"
                  type="text"
                  value={action}
                  onChange={(e) => patch({ action: e.target.value })}
                  placeholder="Open notes and solve one problem"
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="q-goal" className="block text-xs font-medium text-ink-muted mb-1.5">
                Full objective (optional)
              </label>
              <input
                id="q-goal"
                type="text"
                value={fullGoal}
                onChange={(e) => patch({ fullGoal: e.target.value })}
                placeholder="Complete chapter 4 summary"
                className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="q-rank" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Rank
                </label>
                <select
                  id="q-rank"
                  value={rank}
                  onChange={(e) => patch({ rank: e.target.value as QuestRank })}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
                >
                  {QUEST_RANKS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="q-stat" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Stat focus
                </label>
                <select
                  id="q-stat"
                  value={statType}
                  onChange={(e) => patch({ statType: e.target.value as StatType })}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
                >
                  {STAT_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label} — {s.full}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="q-time" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Scheduled time
                </label>
                <input
                  id="q-time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => patch({ scheduledTime: e.target.value })}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink font-mono tabular-nums focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-cat" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Category
                </label>
                <select
                  id="q-cat"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="q-date" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Date (when not repeating)
                </label>
                <input
                  id="q-date"
                  type="date"
                  value={scheduledDate}
                  disabled={selectedDays.length > 0}
                  onChange={(e) => patch({ scheduledDate: e.target.value })}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink font-mono tabular-nums disabled:opacity-45 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            {mode !== 'create' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-ink-muted">Repeat days (optional)</span>
                  <button
                    type="button"
                    onClick={() => patch({ selectedDays: isAllDays ? [] : [...WEEK_DAYS_MON_FIRST] })}
                    className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline transition-colors"
                  >
                    {isAllDays ? 'Clear all' : 'Select all week'}
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEK_DAYS_MON_FIRST.map((day) => {
                    const active = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors border ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                            : 'bg-canvas border-line text-ink-subtle hover:text-ink'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-subtle mt-2">
                  {isAllDays
                    ? 'Repeats every day this week.'
                    : selectedDays.length > 0
                    ? `Repeats on ${selectedDays.join(', ')}.`
                    : `One-time quest scheduled for ${scheduledDate || defaultDate}.`}
                </p>
              </div>
            )}

            <div className="pt-2 border-t border-line flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="text-cyan-600 dark:text-cyan-300">+{rewardPreview.xp} XP</span>
              <span className="text-ink-subtle" aria-hidden="true">·</span>
              <span className="text-amber-600 dark:text-amber-300">+{rewardPreview.gold} Gold</span>
              <span className="text-ink-subtle" aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-300">+{rewardPreview.statGain} {statType}</span>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-3 bg-surface">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
            >
              {mode === 'edit' ? 'Save changes' : 'Save quest'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
