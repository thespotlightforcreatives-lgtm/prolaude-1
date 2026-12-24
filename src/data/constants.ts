import type { PlayerStatsEntity, QuestRank, RewardEntity, StatType } from '../types';

export const RANK_REWARDS: Record<QuestRank, { xp: number; gold: number; statGain: number }> = {
  'E-Rank': { xp: 40, gold: 20, statGain: 1 },
  'D-Rank': { xp: 60, gold: 35, statGain: 1 },
  'C-Rank': { xp: 80, gold: 50, statGain: 1 },
  'B-Rank': { xp: 100, gold: 65, statGain: 1 },
  'A-Rank': { xp: 125, gold: 80, statGain: 2 },
  'S-Rank': { xp: 150, gold: 100, statGain: 2 },
};

export const CATEGORY_STAT_MAP: Record<string, StatType> = {
  'Daily Discipline': 'VIT',
  'Deep Work': 'INT',
  'Fitness & Health': 'STR',
  'Learning': 'INT',
  'Speed & Execution': 'AGI',
  'Mindfulness & Planning': 'SEN',
  'Scheduled Preset': 'INT',
};

export const QUEST_RANKS: QuestRank[] = ['E-Rank', 'D-Rank', 'C-Rank', 'B-Rank', 'A-Rank', 'S-Rank'];

export const STAT_OPTIONS: { key: StatType; label: string; full: string; description: string; colorClass: string; barColor: string }[] = [
  { key: 'STR', label: 'STR', full: 'Strength', description: 'Physical endurance, workouts, stamina', colorClass: 'text-rose-600 dark:text-rose-400', barColor: 'bg-rose-500 dark:bg-rose-400' },
  { key: 'AGI', label: 'AGI', full: 'Agility', description: 'Execution speed, prompt starts, inbox clearance', colorClass: 'text-emerald-600 dark:text-emerald-400', barColor: 'bg-emerald-500 dark:bg-emerald-400' },
  { key: 'INT', label: 'INT', full: 'Intelligence', description: 'Study capacity, deep work, problem solving', colorClass: 'text-cyan-600 dark:text-cyan-400', barColor: 'bg-cyan-500 dark:bg-cyan-400' },
  { key: 'VIT', label: 'VIT', full: 'Vitality', description: 'Sleep, hydration, stress management, recovery', colorClass: 'text-amber-600 dark:text-amber-400', barColor: 'bg-amber-500 dark:bg-amber-400' },
  { key: 'SEN', label: 'SEN', full: 'Sense', description: 'Self-reflection, planning, habit awareness', colorClass: 'text-violet-600 dark:text-violet-400', barColor: 'bg-violet-500 dark:bg-violet-400' },
];

export const REWARD_FILTER_CATEGORIES = [
  'All',
  'Gaming & Shows',
  'Food & Treats',
  'Real-World Wins',
  'Young Adult Perks',
] as const;

export const AVATAR_OPTIONS = [
  { id: 'avatar_shadow_monarch', title: 'Shadow Monarch', description: 'Supreme Commander of Shadows' },
  { id: 'avatar_necromancer', title: 'Shadow Summoner', description: 'Master of Shadow Extraction' },
  { id: 'avatar_mage', title: 'High Arcane Mage', description: 'Intelligence & Deep Focus' },
  { id: 'avatar_assassin', title: 'Swift Assassin', description: 'Speed & Agility Specialist' },
  { id: 'avatar_knight', title: 'Unyielding Knight', description: 'Endurance & Vitality Tank' },
] as const;

export const WHITE_NOISE_TRACKS = [
  { id: 'Binaural Deep Focus Waves (432Hz)', subtitle: 'Gamma waves & harmonic drone for deep focus', mode: 'binaural' as const },
  { id: 'Cyberpunk Rainstorm & Thunder', subtitle: 'Soft ambient rainfall with warm low rumble', mode: 'rain' as const },
  { id: 'Deep Space White Noise Drone', subtitle: 'Low-frequency cosmic brown noise hum', mode: 'space' as const },
  { id: 'Soft Fireplace & Crackling Ember', subtitle: 'Cozy warm hearth bed for calm reading', mode: 'fireplace' as const },
  { id: 'Bamboo Forest Wind & Water', subtitle: 'Gentle filtered wind sweep and stream bed', mode: 'forest' as const },
];

export const INITIAL_PLAYER_STATS: PlayerStatsEntity = {
  id: 1,
  playerName: 'Hunter',
  playerEmail: '',
  avatarId: 'avatar_shadow_monarch',
  level: 1,
  title: 'E-Rank Hunter',
  currentXp: 20,
  maxXp: 100,
  unallocatedStatPoints: 3,
  strength: 0,
  agility: 0,
  intelligence: 0,
  vitality: 0,
  sense: 0,
  focusTokens: 5,
  maxFocusTokens: 5,
  gold: 150,
  streakFreezesCount: 2,
  isPenaltyActive: false,
  penaltyReason: '',
  penaltyEndTime: 0,
  totalQuestsCompleted: 0,
  dailyThresholdPercent: 50,
  preferredWhiteNoise: 'Binaural Deep Focus Waves (432Hz)',
  hasCompletedOnboarding: false,
  joinedTimestamp: Date.now(),
  lastActiveTimestamp: Date.now(),
  lastDailyDigestDate: '',
  lastMidnightCheckDate: '',
};

export const INITIAL_REWARDS: RewardEntity[] = [
  {
    id: 1,
    title: 'Favorite Boba / Coffee Treat',
    category: 'Food & Treats',
    costGold: 250,
    minLevelRequired: 1,
    description: 'Grab your favorite specialty drink or cheat snack.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 2,
    title: '1 Hour Gaming Session',
    category: 'Gaming & Shows',
    costGold: 350,
    minLevelRequired: 2,
    description: 'Play your favorite game guilt-free after clearing daily quests.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 3,
    title: 'Binge 2 Anime / Show Episodes',
    category: 'Gaming & Shows',
    costGold: 500,
    minLevelRequired: 3,
    description: 'Watch 2 episodes of your favorite current series.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 4,
    title: 'Cheat Meal / Favorite Dinner',
    category: 'Food & Treats',
    costGold: 850,
    minLevelRequired: 4,
    description: 'Enjoy a delicious cheat meal or favorite restaurant dinner.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 5,
    title: 'Movie Night with Friends',
    category: 'Young Adult Perks',
    costGold: 1200,
    minLevelRequired: 5,
    description: 'Go to cinema or host a movie stream night.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 6,
    title: 'Buy New Manga / Book / Tech Accessory',
    category: 'Real-World Wins',
    costGold: 2500,
    minLevelRequired: 8,
    description: 'Invest in a physical reward that upgrades your setup or mind.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
  {
    id: 7,
    title: 'S-Rank Weekend Getaway Pass',
    category: 'Real-World Wins',
    costGold: 5000,
    minLevelRequired: 10,
    description: 'A full weekend off grid or mini trip — unlocked only for high-rank hunters.',
    isClaimed: false,
    claimedTimestamp: 0,
    isUserCustom: false,
  },
];

export const ONBOARDING_PRESET_REWARDS = [
  { title: '1 Hour Gaming', category: 'Gaming & Shows', costGold: 350, minLevelRequired: 1, description: '1 hour uninterrupted gaming session' },
  { title: 'Boba / Coffee Treat', category: 'Food & Treats', costGold: 250, minLevelRequired: 1, description: 'Enjoy a delicious drink reward' },
  { title: 'Movie / Show Episode', category: 'Gaming & Shows', costGold: 450, minLevelRequired: 1, description: 'Watch 1 episode or movie guilt-free' },
  { title: 'Cheat Meal / Favorite Food', category: 'Food & Treats', costGold: 850, minLevelRequired: 1, description: 'Reward your discipline with a favorite meal' },
  { title: '30-Min Power Nap', category: 'Real-World Wins', costGold: 200, minLevelRequired: 1, description: 'Rest and recharge guilt-free' },
];

export const BEHAVIORAL_SCIENCE_CARDS = [
  {
    title: "Piers Steel's Procrastination Equation",
    formula: 'Motivation = (Expectancy × Value) / (1 + Impulsiveness × Delay)',
    description:
      'To beat procrastination: raise Expectancy (shrink the first step until it feels effortless), raise Value (tie work to real rewards), lower Delay, and lower Impulsiveness using Focus Hearts.',
  },
  {
    title: "Gollwitzer's Implementation Intentions",
    formula: 'If [Specific Cue], then I will [2-Minute Action]',
    description:
      'A meta-analysis of 94 studies shows specifying the exact time, cue, and opening action roughly doubles follow-through compared to generic goal setting.',
  },
  {
    title: "BJ Fogg's B=MAP Model",
    formula: 'Behavior = Motivation × Ability × Prompt',
    description:
      'When motivation dips, increase Ability by shrinking the quest into a two-minute version. Never depend on willpower alone for a large task.',
  },
  {
    title: "Duhigg's Habit Loop & Atomic Habits",
    formula: 'Cue → Routine → Reward → Investment',
    description:
      'Follow the Never Miss Twice rule: one missed day is a slip, while two missed days forms a new pattern. Keep Streak Repair tokens for true emergencies.',
  },
];

export const TROPHY_DEFINITIONS: {
  id: string;
  title: string;
  desc: string;
  isUnlocked: (stats: PlayerStatsEntity) => boolean;
}[] = [
  { id: 'first_blood', title: 'First Blood', desc: 'Completed 1st Quest', isUnlocked: (s) => s.totalQuestsCompleted >= 1 },
  { id: 'apprentice', title: 'Quest Apprentice', desc: 'Completed 5+ Quests', isUnlocked: (s) => s.totalQuestsCompleted >= 5 },
  { id: 'slayer', title: 'Quest Slayer', desc: 'Completed 15+ Quests', isUnlocked: (s) => s.totalQuestsCompleted >= 15 },
  { id: 'conqueror', title: 'Dungeon Master', desc: 'Completed 30+ Quests', isUnlocked: (s) => s.totalQuestsCompleted >= 30 },
  { id: 'lvl_3', title: 'Rising Hunter', desc: 'Reached Level 3', isUnlocked: (s) => s.level >= 3 },
  { id: 'lvl_5', title: 'S-Rank Prospect', desc: 'Reached Level 5', isUnlocked: (s) => s.level >= 5 },
  { id: 'lvl_10', title: 'Monarch Awakening', desc: 'Reached Level 10', isUnlocked: (s) => s.level >= 10 },
  { id: 'str_5', title: 'Iron Will', desc: 'Strength 5+', isUnlocked: (s) => s.strength >= 5 },
  { id: 'int_5', title: 'Grand Strategist', desc: 'Intelligence 5+', isUnlocked: (s) => s.intelligence >= 5 },
  { id: 'agi_5', title: 'Phantom Speed', desc: 'Agility 5+', isUnlocked: (s) => s.agility >= 5 },
  { id: 'vit_5', title: 'Titan Endurance', desc: 'Vitality 5+', isUnlocked: (s) => s.vitality >= 5 },
  { id: 'sen_5', title: 'Perceptive Eye', desc: 'Sense 5+', isUnlocked: (s) => s.sense >= 5 },
  { id: 'gold_500', title: 'Gold Stash', desc: 'Accumulated 500+ Gold', isUnlocked: (s) => s.gold >= 500 },
  { id: 'gold_1000', title: 'Wealthy Hunter', desc: 'Accumulated 1,000+ Gold', isUnlocked: (s) => s.gold >= 1000 },
];

export function getHunterTitleForLevel(level: number): string {
  if (level >= 50) return 'Shadow Monarch';
  if (level >= 30) return 'S-Rank High Hunter';
  if (level >= 20) return 'A-Rank Guild Master';
  if (level >= 15) return 'B-Rank Veteran';
  if (level >= 10) return 'C-Rank Specialist';
  if (level >= 5) return 'D-Rank Adventurer';
  return 'E-Rank Hunter';
}

export function getMaxXpForLevel(level: number): number {
  return Math.round(100 * Math.pow(1.25, Math.max(0, level - 1)));
}

export function formatLocalDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DAY_ABBR_BY_JS_DAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
export const WEEK_DAYS_MON_FIRST = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
export const MONTH_NAMES = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
] as const;

export function questAppliesToDate(
  quest: { scheduledDate: string; repeatDays: string },
  dateStr: string,
  dayAbbr: string,
  includeTodayUndated = false,
  isToday = false
): boolean {
  if (quest.scheduledDate) {
    return quest.scheduledDate === dateStr;
  }
  if (quest.repeatDays) {
    return (
      quest.repeatDays.includes(dayAbbr) ||
      quest.repeatDays.includes('ALL') ||
      quest.repeatDays.includes('REST_OF_WEEK')
    );
  }
  return includeTodayUndated && isToday;
}
