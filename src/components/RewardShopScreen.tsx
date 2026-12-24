import { useState } from 'react';
import { Lock, Plus, Trash2, X } from 'lucide-react';
import type { PlayerStatsEntity, RewardEntity } from '../types';
import { REWARD_FILTER_CATEGORIES } from '../data/constants';

interface RewardShopScreenProps {
  rewards: RewardEntity[];
  stats: PlayerStatsEntity;
  onClaimReward: (reward: RewardEntity) => void;
  onAddReward: (payload: {
    title: string;
    category: string;
    costGold: number;
    minLevelRequired: number;
    description: string;
  }) => void;
  onDeleteReward: (id: number) => void;
}

export function RewardShopScreen({
  rewards,
  stats,
  onClaimReward,
  onAddReward,
  onDeleteReward,
}: RewardShopScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Gaming & Shows');
  const [costGold, setCostGold] = useState('250');
  const [minLevel, setMinLevel] = useState('1');
  const [description, setDescription] = useState('');

  const filtered =
    selectedCategory === 'All'
      ? rewards
      : rewards.filter((r) => r.category === selectedCategory);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReward({
      title: title.trim(),
      category,
      costGold: Number.parseInt(costGold, 10) || 250,
      minLevelRequired: Number.parseInt(minLevel, 10) || 1,
      description: description.trim(),
    });
    setTitle('');
    setDescription('');
    setCostGold('250');
    setMinLevel('1');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Reward Shop</h1>
          <p className="text-sm text-ink-subtle mt-0.5">
            Spend earned Gold on real-world rewards unlocked by your level.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add reward</span>
        </button>
      </div>

      <section className="rounded-2xl bg-surface border border-line p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs text-ink-subtle">Available discipline Gold</p>
          <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {stats.gold} Gold
          </p>
        </div>
        <p className={`text-sm ${stats.isPenaltyActive ? 'text-rose-600 dark:text-rose-400' : 'text-ink-muted'}`}>
          {stats.isPenaltyActive
            ? 'Rewards locked while the Penalty Zone is active.'
            : `Hunter Level ${stats.level} · Higher ranks unlock bigger rewards.`}
        </p>
      </section>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-line overflow-x-auto">
        {REWARD_FILTER_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat
                ? 'bg-surface-elevated text-amber-700 dark:text-amber-300'
                : 'text-ink-subtle hover:text-ink'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-line p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-ink">No rewards in this category</h2>
          <p className="text-sm text-ink-subtle">Add a custom real-life reward to motivate your daily quests.</p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 text-sm font-semibold hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            <span>Add reward</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((reward) => {
            const levelMet = stats.level >= reward.minLevelRequired;
            const canRedeem =
              levelMet &&
              stats.gold >= reward.costGold &&
              !stats.isPenaltyActive &&
              !reward.isClaimed;

            return (
              <article
                key={reward.id}
                className={`rounded-2xl border p-5 flex flex-col gap-4 transition-colors ${
                  reward.isClaimed
                    ? 'bg-surface/50 border-line opacity-70'
                    : 'bg-surface border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-subtle mb-1">
                      <span>{reward.category}</span>
                      {reward.minLevelRequired > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={levelMet ? 'text-cyan-600 dark:text-cyan-300' : 'text-rose-600 dark:text-rose-400'}>
                            Level {reward.minLevelRequired}+
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className={`text-base font-semibold leading-snug ${reward.isClaimed ? 'text-ink-subtle line-through' : 'text-ink'}`}>
                      {reward.title}
                    </h3>
                  </div>
                  {reward.isUserCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteReward(reward.id)}
                      aria-label={`Delete ${reward.title}`}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-ink-subtle leading-relaxed flex-1">
                  {reward.description}
                </p>

                <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                  <span className="font-mono text-sm font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {reward.costGold} Gold
                  </span>

                  {reward.isClaimed ? (
                    <span className="text-xs font-medium text-ink-subtle">Redeemed</span>
                  ) : !levelMet ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Level {reward.minLevelRequired}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canRedeem}
                      onClick={() => onClaimReward(reward)}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0"
                    >
                      Redeem
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-reward-title"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-surface border border-line-strong overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 id="add-reward-title" className="text-lg font-semibold text-ink">
                Add custom reward
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label htmlFor="r-title" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Reward title
                </label>
                <input
                  id="r-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend cinema night"
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="r-cost" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Gold cost
                  </label>
                  <input
                    id="r-cost"
                    type="number"
                    min={10}
                    value={costGold}
                    onChange={(e) => setCostGold(e.target.value)}
                    className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="r-lvl" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Min level
                  </label>
                  <input
                    id="r-lvl"
                    type="number"
                    min={1}
                    max={50}
                    value={minLevel}
                    onChange={(e) => setMinLevel(e.target.value)}
                    className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="r-cat" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Category
                </label>
                <select
                  id="r-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none"
                >
                  {REWARD_FILTER_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="r-desc" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Description
                </label>
                <textarea
                  id="r-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short note about what you earned"
                  className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-amber-500 focus:outline-none resize-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 min-h-[42px] rounded-xl text-sm text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 min-h-[42px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 text-sm font-semibold hover:opacity-90"
              >
                Save reward
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
