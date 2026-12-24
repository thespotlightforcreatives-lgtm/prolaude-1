export type StatType = 'STR' | 'AGI' | 'INT' | 'VIT' | 'SEN';

export type QuestRank = 'E-Rank' | 'D-Rank' | 'C-Rank' | 'B-Rank' | 'A-Rank' | 'S-Rank';

export type AppTab = 'quests' | 'reminders' | 'focus' | 'status' | 'rewards' | 'coach';

export type RewardCategory =
  | 'Gaming & Shows'
  | 'Food & Treats'
  | 'Real-World Wins'
  | 'Young Adult Perks'
  | 'Entertainment'
  | 'Treats'
  | 'Rest'
  | 'Custom Setup Perks';

export interface QuestEntity {
  id: number;
  title: string;
  category: string;
  rank: QuestRank;
  cue: string;
  action: string;
  fullGoal: string;
  xpReward: number;
  goldReward: number;
  statType: StatType;
  statGain: number;
  scheduledTime: string; // HH:MM
  isCompleted: boolean;
  lastCompletedTimestamp: number;
  streakCount: number;
  missedCount: number;
  scheduledDate: string; // YYYY-MM-DD or ''
  repeatDays: string; // 'MON,TUE' or 'REST_OF_WEEK' or ''
  lastAwardedXp?: number;
  lastAwardedGold?: number;
  lastAwardedStatGain?: number;
}

export interface QuestDraft {
  title: string;
  category: string;
  rank: QuestRank;
  cue: string;
  action: string;
  fullGoal: string;
  statType: StatType;
  scheduledTime: string;
  scheduledDate: string;
  selectedDays: string[];
}

export interface PlayerStatsEntity {
  id: number;
  playerName: string;
  playerEmail: string;
  avatarId: string;
  level: number;
  title: string;
  currentXp: number;
  maxXp: number;
  unallocatedStatPoints: number;
  strength: number;
  agility: number;
  intelligence: number;
  vitality: number;
  sense: number;
  focusTokens: number;
  maxFocusTokens: number;
  gold: number;
  streakFreezesCount: number;
  isPenaltyActive: boolean;
  penaltyReason: string;
  penaltyEndTime: number;
  totalQuestsCompleted: number;
  dailyThresholdPercent: number;
  preferredWhiteNoise: string;
  hasCompletedOnboarding: boolean;
  joinedTimestamp: number;
  lastActiveTimestamp: number;
  lastDailyDigestDate: string;
  lastMidnightCheckDate: string;
}

export interface RewardEntity {
  id: number;
  title: string;
  category: string;
  costGold: number;
  minLevelRequired: number;
  description: string;
  isClaimed: boolean;
  claimedTimestamp: number;
  isUserCustom: boolean;
}

export interface NotificationLogEntity {
  id: number;
  title: string;
  message: string;
  channel: 'Push' | 'Email';
  framingType: string;
  timestamp: number;
}

export interface AiMessage {
  id: string;
  sender: 'System' | 'User';
  content: string;
  timestamp: number;
  isError?: boolean;
}

export interface DungeonActivity {
  id: number;
  title: string;
  isCompleted: boolean;
}

export interface DailyClockState {
  todayDate: string; // YYYY-MM-DD local
  secondsUntilCutoff: number;
  isPastDailyCutoff: boolean;
}

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'cyan' | 'gold' | 'emerald' | 'crimson';
}
