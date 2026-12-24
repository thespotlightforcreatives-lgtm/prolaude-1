import { useState } from 'react';
import { Bell, Check, ChevronLeft, ChevronRight, ShoppingBag, Trophy, X } from 'lucide-react';
import type { PlayerStatsEntity, RewardEntity } from '../types';
import { AVATAR_OPTIONS, ONBOARDING_PRESET_REWARDS, WHITE_NOISE_TRACKS } from '../data/constants';
import { AvatarGlyph } from './AvatarGlyph';

interface OnboardingWizardModalProps {
  open: boolean;
  fullScreen?: boolean;
  stats: PlayerStatsEntity;
  onClose: () => void;
  onComplete: (
    name: string,
    email: string,
    avatarId: string,
    whiteNoise: string,
    customRewards: Omit<RewardEntity, 'id' | 'isClaimed' | 'claimedTimestamp'>[]
  ) => void;
}

const WALKTHROUGH_SLIDES = [
  {
    title: 'Daily quests and streaks',
    subtitle: 'Daily discipline and goal management',
    icon: Check,
    description:
      'Complete daily quests to earn XP, Gold, and stat points. Reach your daily threshold before 11:59 PM to protect your streak momentum.',
  },
  {
    title: 'Pre-deadline and morning digests',
    subtitle: 'Stay ahead of every scheduled cue',
    icon: Bell,
    description:
      'Use calendar reminders and download .ics invites directly from any quest card so important routines stay visible across your devices.',
  },
  {
    title: 'Stat allocation and trophies',
    subtitle: 'E-Rank to Shadow Monarch',
    icon: Trophy,
    description:
      'Level up to gain unallocated stat points for STR, AGI, INT, VIT, and SEN, and reveal secret trophies as you hit milestones.',
  },
  {
    title: 'Real rewards and focus audio',
    subtitle: 'Work hard, reward yourself',
    icon: ShoppingBag,
    description:
      'Spend Gold in the Reward Shop on personal real-life rewards and run ambient focus waves inside the Focus Dungeon timer.',
  },
];

export function OnboardingWizardModal({
  open,
  fullScreen = false,
  stats,
  onClose,
  onComplete,
}: OnboardingWizardModalProps) {
  const [phase, setPhase] = useState<'setup' | 'walkthrough'>('setup');
  const [slideIdx, setSlideIdx] = useState(0);

  const [name, setName] = useState(stats.playerName === 'Hunter' ? '' : stats.playerName);
  const [email, setEmail] = useState(stats.playerEmail);
  const [avatarId, setAvatarId] = useState(stats.avatarId);
  const [whiteNoise, setWhiteNoise] = useState(stats.preferredWhiteNoise);
  const [selectedRewards, setSelectedRewards] = useState<
    Omit<RewardEntity, 'id' | 'isClaimed' | 'claimedTimestamp'>[]
  >([]);
  const [customTitle, setCustomTitle] = useState('');
  const [customCost, setCustomCost] = useState('100');

  if (!open) return null;

  const togglePreset = (preset: (typeof ONBOARDING_PRESET_REWARDS)[number]) => {
    setSelectedRewards((prev) => {
      if (prev.some((r) => r.title === preset.title)) {
        return prev.filter((r) => r.title !== preset.title);
      }
      return [...prev, { ...preset, isUserCustom: true }];
    });
  };

  const handleAddCustom = () => {
    if (!customTitle.trim()) return;
    setSelectedRewards((prev) => [
      ...prev,
      {
        title: customTitle.trim(),
        category: 'Custom Setup Perks',
        costGold: Number.parseInt(customCost, 10) || 100,
        minLevelRequired: 1,
        description: 'Personal reward created during setup.',
        isUserCustom: true,
      },
    ]);
    setCustomTitle('');
  };

  const handleFinish = () => {
    onComplete(name.trim() || 'Hunter', email.trim(), avatarId, whiteNoise, selectedRewards);
    setPhase('setup');
    setSlideIdx(0);
    onClose();
  };

  const currentSlide = WALKTHROUGH_SLIDES[slideIdx];
  const SlideIcon = currentSlide.icon;

  const content = (
    <div
      className={`w-full max-w-2xl flex flex-col bg-surface border border-line-strong rounded-2xl overflow-hidden ${
        fullScreen ? 'my-8' : 'max-h-[90vh]'
      }`}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-line">
        <div>
          <h2 id="onboarding-title" className="text-lg font-semibold text-ink">
            {phase === 'setup' ? 'LAUDE — System Awakening Setup' : 'Quick walkthrough'}
          </h2>
          {fullScreen && phase === 'setup' && (
            <p className="text-xs text-ink-subtle mt-0.5">
              Set up your Hunter profile, ambience, and initial real-world rewards.
            </p>
          )}
        </div>
        {!fullScreen && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup wizard"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {phase === 'setup' ? (
        <>
          <div className={`px-6 py-5 space-y-6 ${fullScreen ? '' : 'flex-1 overflow-y-auto'}`}>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                1. Hunter identity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Hunter name"
                  className="rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email for calendar invites"
                  className="rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                2. Avatar class
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const selected = avatarId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatarId(opt.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-cyan-500/12 border-cyan-500 text-ink'
                          : 'bg-canvas border-line text-ink-muted hover:border-line-strong'
                      }`}
                    >
                      <AvatarGlyph avatarId={opt.id} className="w-5 h-5 text-cyan-600 dark:text-cyan-300 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{opt.title}</p>
                        <p className="text-xs text-ink-subtle truncate">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                3. Preferred focus ambience
              </h3>
              <select
                value={whiteNoise}
                onChange={(e) => setWhiteNoise(e.target.value)}
                className="w-full rounded-xl bg-canvas border border-line-strong px-3.5 py-2.5 text-sm text-ink focus:border-cyan-500 focus:outline-none"
              >
                {WHITE_NOISE_TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                4. Starting real-world rewards
              </h3>
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {ONBOARDING_PRESET_REWARDS.map((preset) => {
                  const added = selectedRewards.some((r) => r.title === preset.title);
                  return (
                    <div key={preset.title} className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-canvas">
                      <div>
                        <p className="text-sm text-ink">{preset.title}</p>
                        <p className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
                          {preset.costGold} Gold
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePreset(preset)}
                        className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors ${
                          added
                            ? 'border-rose-500/40 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10'
                            : 'border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
                        }`}
                      >
                        {added ? 'Remove' : 'Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Custom reward title"
                  className="flex-1 rounded-xl bg-canvas border border-line-strong px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  value={customCost}
                  onChange={(e) => setCustomCost(e.target.value)}
                  aria-label="Gold cost"
                  className="w-24 rounded-xl bg-canvas border border-line-strong px-3 py-2 text-sm font-mono tabular-nums text-ink focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustom}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-amber-500 dark:bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-400"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-3">
            {!fullScreen && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('walkthrough')}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Continue to walkthrough
            </button>
          </div>
        </>
      ) : (
        <div className="p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/12 border border-cyan-500/40 flex items-center justify-center text-cyan-600 dark:text-cyan-300 mx-auto">
            <SlideIcon className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-ink">{currentSlide.title}</h3>
            <p className="text-sm text-amber-600 dark:text-amber-300">{currentSlide.subtitle}</p>
          </div>
          <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
            {currentSlide.description}
          </p>
          <div className="flex items-center justify-center gap-2">
            {WALKTHROUGH_SLIDES.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i === slideIdx ? 'w-6 bg-cyan-500 dark:bg-cyan-400' : 'w-2 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => (slideIdx === 0 ? setPhase('setup') : setSlideIdx((s) => s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-line-strong text-sm text-ink hover:bg-surface-elevated"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() =>
                slideIdx < WALKTHROUGH_SLIDES.length - 1
                  ? setSlideIdx((s) => s + 1)
                  : handleFinish()
              }
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-90"
            >
              <span>{slideIdx < WALKTHROUGH_SLIDES.length - 1 ? 'Next' : 'Enter LAUDE'}</span>
              {slideIdx < WALKTHROUGH_SLIDES.length - 1 && <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
        {content}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {content}
    </div>
  );
}
