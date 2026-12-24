import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Lock,
  LogOut,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import type { PlayerStatsEntity, StatType } from '../types';
import { AVATAR_OPTIONS, STAT_OPTIONS, TROPHY_DEFINITIONS } from '../data/constants';
import { AvatarGlyph } from './AvatarGlyph';

interface PlayerStatusScreenProps {
  stats: PlayerStatsEntity;
  onAllocateStat: (stat: StatType) => void;
  onUseStreakRepair: () => void;
  onUpdateProfile: (name: string, avatarId: string, email: string) => void;
  onOpenSetupWizard: () => void;
  accountEmail?: string | null;
  onSignOut?: () => void;
  localDataAvailable?: boolean;
  onImportLocalData?: () => void;
}

export function PlayerStatusScreen({
  stats,
  onAllocateStat,
  onUseStreakRepair,
  onUpdateProfile,
  onOpenSetupWizard,
  accountEmail,
  onSignOut,
  localDataAvailable,
  onImportLocalData,
}: PlayerStatusScreenProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [showRepairInfo, setShowRepairInfo] = useState(false);

  const [nameInput, setNameInput] = useState(stats.playerName);
  const [emailInput, setEmailInput] = useState(stats.playerEmail);
  const [avatarInput, setAvatarInput] = useState(stats.avatarId);

  const maxStat = Math.max(
    stats.strength,
    stats.agility,
    stats.intelligence,
    stats.vitality,
    stats.sense,
    10
  );
  const xpPercent = stats.maxXp > 0 ? Math.min(100, Math.round((stats.currentXp / stats.maxXp) * 100)) : 0;

  const unlockedTrophies = TROPHY_DEFINITIONS.filter((t) => t.isUnlocked(stats));

  const openEdit = () => {
    setNameInput(stats.playerName);
    setEmailInput(stats.playerEmail);
    setAvatarInput(stats.avatarId);
    setEditOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(nameInput, avatarInput, emailInput);
    setEditOpen(false);
  };

  const statValues: Record<StatType, number> = {
    STR: stats.strength,
    AGI: stats.agility,
    INT: stats.intelligence,
    VIT: stats.vitality,
    SEN: stats.sense,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Hunter Status</h1>
          <p className="text-sm text-ink-subtle mt-0.5">
            Attributes, unlocked trophies, and streak protection.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSetupWizard}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-xl border border-line-strong text-sm text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Setup wizard</span>
          </button>
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Pencil className="w-4 h-4" />
            <span>Edit profile</span>
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title={accountEmail ? `Signed in as ${accountEmail}` : 'Sign out'}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-xl border border-line-strong text-sm text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/40 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </div>

      {localDataAvailable && onImportLocalData && (
        <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink">
            Found previous local data in this browser. Import it into your signed-in account?
          </p>
          <button
            type="button"
            onClick={onImportLocalData}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import local data</span>
          </button>
        </div>
      )}

      <section className="rounded-2xl bg-surface border border-line p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-surface-elevated border border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <AvatarGlyph avatarId={stats.avatarId} className="w-9 h-9" />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-subtle">
              <span className="text-amber-600 dark:text-amber-400 font-semibold">{stats.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Level {stats.level}</span>
              {stats.playerEmail && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{stats.playerEmail}</span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-bold text-ink truncate">{stats.playerName}</h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm font-mono tabular-nums">
              <span className="text-amber-600 dark:text-amber-300">{stats.gold} Gold</span>
              <span className="text-cyan-600 dark:text-cyan-300">{stats.totalQuestsCompleted} quests cleared</span>
              {stats.unallocatedStatPoints > 0 && (
                <span className="text-emerald-600 dark:text-emerald-300 font-semibold">
                  {stats.unallocatedStatPoints} stat pt{stats.unallocatedStatPoints === 1 ? '' : 's'} available
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-line">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-ink-subtle">XP progression</span>
            <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-300">
              {stats.currentXp} / {stats.maxXp} XP
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-elevated overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-surface border border-line p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">Core attributes</h2>
              <p className="text-xs text-ink-subtle mt-0.5">
                Allocate unspent points earned when leveling up.
              </p>
            </div>
            {stats.unallocatedStatPoints > 0 && (
              <span className="text-xs font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-300">
                {stats.unallocatedStatPoints} ready
              </span>
            )}
          </div>

          <div className="divide-y divide-line">
            {STAT_OPTIONS.map((stat) => {
              const val = statValues[stat.key];
              const pct = Math.min(100, Math.round((val / maxStat) * 100));
              return (
                <div key={stat.key} className="py-4 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className={`text-sm font-semibold ${stat.colorClass}`}>{stat.label}</span>
                      <span className="text-sm text-ink font-medium ml-2">{stat.full}</span>
                      <p className="text-xs text-ink-subtle mt-0.5">{stat.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`font-mono text-lg font-bold tabular-nums ${stat.colorClass}`}>
                        {val}
                      </span>
                      {stats.unallocatedStatPoints > 0 && (
                        <button
                          type="button"
                          onClick={() => onAllocateStat(stat.key)}
                          aria-label={`Add 1 point to ${stat.full}`}
                          className="min-w-[40px] min-h-[38px] px-2.5 rounded-lg bg-surface-elevated border border-line-strong text-xs font-mono font-semibold text-ink hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                        >
                          +1
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${stat.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-semibold text-ink">Achieved trophies</h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
                {unlockedTrophies.length} unlocked
              </span>
            </div>
            <p className="text-xs text-ink-subtle">
              Secret trophies stay hidden until you unlock them through real milestones.
            </p>

            {unlockedTrophies.length === 0 ? (
              <div className="rounded-xl bg-canvas border border-line p-6 text-center space-y-2">
                <Lock className="w-6 h-6 text-ink-subtle mx-auto" />
                <p className="text-sm font-medium text-ink">Secret trophies hidden</p>
                <p className="text-xs text-ink-subtle">
                  Clear daily quests, level up, save Gold, and build stats to reveal them.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
                {unlockedTrophies.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl bg-surface-elevated border border-amber-500/40 p-3.5 text-center space-y-1"
                  >
                    <Trophy className="w-4 h-4 text-amber-500 mx-auto" />
                    <p className="text-xs font-semibold text-ink">{t.title}</p>
                    <p className="text-[11px] text-amber-600 dark:text-amber-300">{t.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <h2 className="text-base font-semibold text-ink">Streak repair</h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
                {stats.streakFreezesCount} left
              </span>
            </div>
            <p className="text-sm text-ink-subtle leading-relaxed">
              Apply a repair token to shield one missed day and preserve momentum.
            </p>
            <button
              type="button"
              onClick={() => setShowRepairInfo((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline transition-colors"
            >
              {showRepairInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              <span>{showRepairInfo ? 'Hide details' : 'How streak repair works'}</span>
            </button>
            {showRepairInfo && (
              <ul className="space-y-1.5 text-xs text-ink-muted border-t border-line pt-3 list-disc list-inside">
                <li>Never Miss Twice: one slip is normal, two in a row builds a new habit.</li>
                <li>Applying a token decrements your balance by 1 token (does not alter past calendar colors).</li>
                <li>Refills to 2 tokens monthly, with bonus tokens earned at milestone levels.</li>
              </ul>
            )}
            <button
              type="button"
              disabled={stats.streakFreezesCount <= 0}
              onClick={onUseStreakRepair}
              className="w-full py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
            >
              Apply repair token
            </button>
          </section>
        </div>
      </div>

      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-2xl bg-surface border border-line-strong overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 id="edit-profile-title" className="text-lg font-semibold text-ink">
                Edit profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close modal"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label htmlFor="p-name" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Hunter name
                </label>
                <input
                  id="p-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="p-email" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Email (for calendar invites)
                </label>
                <input
                  id="p-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="hunter@example.com"
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <span className="block text-xs font-medium text-ink-muted mb-2">Avatar class</span>
                <div className="grid grid-cols-5 gap-2">
                  {AVATAR_OPTIONS.map((opt) => {
                    const selected = avatarInput === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.title}
                        onClick={() => setAvatarInput(opt.id)}
                        className={`h-14 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                            : 'bg-canvas border-line text-ink-subtle hover:text-ink'
                        }`}
                      >
                        <AvatarGlyph avatarId={opt.id} className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 min-h-[42px] rounded-xl text-sm text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 min-h-[42px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90"
              >
                Save profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
