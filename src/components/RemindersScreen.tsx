import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { DailyClockState, PlayerStatsEntity, QuestEntity } from '../types';
import { DAY_ABBR_BY_JS_DAY, MONTH_NAMES, questAppliesToDate } from '../data/constants';
import { QuestModal } from './QuestModal';

interface RemindersScreenProps {
  quests: QuestEntity[];
  stats: PlayerStatsEntity;
  dailyClock: DailyClockState;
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
  onDeleteQuest: (id: number) => void;
  onToggleQuest: (quest: QuestEntity) => void;
}

const WEEK_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function RemindersScreen({
  quests,
  stats,
  dailyClock,
  onAddQuest,
  onUpdateQuest,
  onDeleteQuest,
  onToggleQuest,
}: RemindersScreenProps) {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  // Opens with NO date selected per spec
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<QuestEntity | null>(null);

  const monthName = MONTH_NAMES[selectedMonth];
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstJsDay = new Date(selectedYear, selectedMonth, 1).getDay();
  const startOffset = (firstJsDay + 6) % 7;

  const safeSelectedDay = selectedDay ? Math.min(selectedDay, daysInMonth) : null;
  const selectedDateStr = safeSelectedDay
    ? `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(safeSelectedDay).padStart(2, '0')}`
    : dailyClock.todayDate;

  const selectedDayAbbr = safeSelectedDay
    ? DAY_ABBR_BY_JS_DAY[new Date(selectedYear, selectedMonth, safeSelectedDay).getDay()]
    : DAY_ABBR_BY_JS_DAY[now.getDay()];

  const startOfJoinedDay = useMemo(() => {
    const d = new Date(stats.joinedTimestamp);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [stats.joinedTimestamp]);

  const startOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const { completedDays, missedDays, presetDays } = useMemo(() => {
    const completed = new Set<number>();
    const missed = new Set<number>();
    const preset = new Set<number>();

    for (let day = 1; day <= daysInMonth; day++) {
      const cellStart = new Date(selectedYear, selectedMonth, day, 0, 0, 0, 0).getTime();
      const cellEnd = new Date(selectedYear, selectedMonth, day, 23, 59, 59, 999).getTime();
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayAbbr = DAY_ABBR_BY_JS_DAY[new Date(selectedYear, selectedMonth, day).getDay()];
      const isTodayAfterCutoff = dateStr === dailyClock.todayDate && dailyClock.isPastDailyCutoff;

      const hasCompleted =
        cellEnd >= startOfJoinedDay &&
        cellStart <= startOfToday + 86400000 - 1 &&
        quests.some(
          (q) =>
            (q.scheduledDate === dateStr && q.isCompleted) ||
            (q.lastCompletedTimestamp >= cellStart && q.lastCompletedTimestamp <= cellEnd)
        );

      if (hasCompleted) {
        completed.add(day);
        continue;
      }

      const canBeMissed =
        cellEnd >= startOfJoinedDay && (cellStart < startOfToday || isTodayAfterCutoff);
      if (canBeMissed && quests.some((q) => q.scheduledDate === dateStr && !q.isCompleted)) {
        missed.add(day);
        continue;
      }

      const hasPreset = quests.some((q) => {
        if (q.isCompleted) return false;
        if (q.scheduledDate) return q.scheduledDate === dateStr;
        if (q.repeatDays) {
          return (
            cellStart >= startOfToday &&
            (q.repeatDays.includes(dayAbbr) ||
              q.repeatDays.includes('ALL') ||
              q.repeatDays.includes('REST_OF_WEEK'))
          );
        }
        return false;
      });
      if (hasPreset) preset.add(day);
    }

    return { completedDays: completed, missedDays: missed, presetDays: preset };
  }, [daysInMonth, selectedYear, selectedMonth, quests, startOfJoinedDay, startOfToday, dailyClock.todayDate, dailyClock.isPastDailyCutoff]);

  const dayQuests = useMemo(() => {
    if (!safeSelectedDay) return [];
    return quests.filter((q) => questAppliesToDate(q, selectedDateStr, selectedDayAbbr, false, false));
  }, [quests, safeSelectedDay, selectedDateStr, selectedDayAbbr]);

  const handlePrevMonth = () => {
    setSelectedDay(null);
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDay(null);
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const totalCells = startOffset + daysInMonth;
  const totalWeeks = Math.ceil(totalCells / 7);

  const handleSave = (payload: Parameters<typeof onAddQuest>[0] & { id?: number }) => {
    if (payload.id && editingQuest) {
      onUpdateQuest({ ...editingQuest, ...payload, id: editingQuest.id });
    } else {
      onAddQuest(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Quest Reminders</h1>
          <p className="text-sm text-ink-subtle mt-0.5">
            Schedule preset quests and repeating weekly reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingQuest(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Preset quest</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-surface border border-line p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-semibold text-ink tracking-wide">
              {monthName.charAt(0) + monthName.slice(1).toLowerCase()} {selectedYear}
            </h2>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-5 text-xs text-ink-subtle mb-5">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Done (✓)</span>
            <span className="text-rose-600 dark:text-rose-400 font-medium">Missed (×)</span>
            <span className="text-ink font-medium">Preset (•)</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
            {WEEK_HEADERS.map((h, i) => (
              <div key={i} className="text-xs font-medium text-ink-subtle py-1">
                {h}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: totalWeeks * 7 }).map((_, idx) => {
              const dayNum = idx - startOffset + 1;
              if (dayNum < 1 || dayNum > daysInMonth) {
                return <div key={idx} className="h-12" />;
              }
              const isDone = completedDays.has(dayNum);
              const isMissed = missedDays.has(dayNum);
              const isPreset = presetDays.has(dayNum);
              const isSelected = safeSelectedDay === dayNum;
              const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isToday = dateStr === dailyClock.todayDate;

              let cellClass = 'bg-canvas border-line text-ink-muted hover:border-line-strong';
              if (isDone) cellClass = 'bg-emerald-500/12 border-emerald-500/45 text-emerald-700 dark:text-emerald-300';
              else if (isMissed) cellClass = 'bg-rose-500/12 border-rose-500/45 text-rose-700 dark:text-rose-300';
              else if (isPreset) cellClass = 'bg-ink/8 border-ink/40 text-ink';

              if (isSelected) cellClass += ' ring-2 ring-cyan-500 dark:ring-cyan-400 border-cyan-500 dark:border-cyan-400';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedDay(dayNum === safeSelectedDay ? null : dayNum)}
                  className={`h-12 sm:h-13 rounded-xl border flex flex-col items-center justify-center transition-colors font-mono tabular-nums ${cellClass}`}
                >
                  <span className={`text-xs ${isToday ? 'font-bold underline underline-offset-2' : 'font-medium'}`}>
                    {dayNum}
                  </span>
                  <span className="text-[10px] leading-none mt-0.5 h-3">
                    {isDone ? '✓' : isMissed ? '×' : isPreset ? '•' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-surface border border-line p-5 sm:p-6 space-y-4">
          {!safeSelectedDay ? (
            <div className="py-10 text-center space-y-2">
              <h3 className="text-base font-semibold text-ink">Select a date</h3>
              <p className="text-sm text-ink-subtle">
                Tap a date on the calendar to view or schedule preset quests.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h3 className="text-base font-semibold text-ink">
                    {monthName.charAt(0) + monthName.slice(1).toLowerCase()} {safeSelectedDay}, {selectedYear}
                  </h3>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    {selectedDayAbbr} · {dayQuests.length} quest{dayQuests.length === 1 ? '' : 's'} scheduled
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuest(null);
                    setModalOpen(true);
                  }}
                  className="text-xs font-medium text-cyan-700 dark:text-cyan-400 px-3 py-2 min-h-[38px] rounded-lg border border-cyan-500/35 hover:bg-cyan-500/10 transition-colors whitespace-nowrap shrink-0"
                >
                  Add preset
                </button>
              </div>

              {dayQuests.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm text-ink font-medium">No preset quests scheduled</p>
                  <p className="text-xs text-ink-subtle">
                    Use Add preset to assign a quest or repeating reminder to this date.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {dayQuests.map((quest) => (
                    <div key={quest.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-subtle font-mono tabular-nums">
                            <span className="text-cyan-600 dark:text-cyan-300">{quest.rank}</span>
                            <span aria-hidden="true">·</span>
                            <span>{quest.scheduledTime}</span>
                            {quest.repeatDays && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-600 dark:text-amber-300 font-sans">
                                  {quest.repeatDays === 'REST_OF_WEEK' || quest.repeatDays === 'ALL'
                                    ? 'Repeats all week'
                                    : `Repeats ${quest.repeatDays}`}
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className={`text-sm font-semibold mt-0.5 ${quest.isCompleted ? 'text-ink-subtle line-through' : 'text-ink'}`}>
                            {quest.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuest(quest);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${quest.title}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-surface-elevated transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteQuest(quest.id)}
                            aria-label={`Delete ${quest.title}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-rose-500 hover:bg-surface-elevated transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-ink-subtle leading-relaxed">
                        Cue: {quest.cue} · Step: <span className="text-ink-muted">{quest.action}</span>
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
                          +{quest.xpReward} XP · +{quest.goldReward} Gold
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleQuest(quest)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors ${
                            quest.isCompleted
                              ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10'
                              : 'border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10'
                          }`}
                        >
                          {quest.isCompleted ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          <span>{quest.isCompleted ? 'Undo' : 'Clear'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <QuestModal
        open={modalOpen}
        mode={editingQuest ? 'edit' : 'preset'}
        defaultDate={selectedDateStr}
        defaultLabel={`${monthName.charAt(0) + monthName.slice(1).toLowerCase()} ${safeSelectedDay ?? now.getDate()}, ${selectedYear}`}
        initialQuest={editingQuest}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
