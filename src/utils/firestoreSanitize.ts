import type {
  AiMessage,
  DungeonActivity,
  NotificationLogEntity,
  PlayerStatsEntity,
  QuestEntity,
  QuestRank,
  RewardEntity,
  StatType,
} from '../types';

// Constants mirrored verbatim from firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  id: 128,
  displayName: 80,
  playerName: 80,
  playerEmail: 160,
  avatarId: 64,
  title: 64,
  penaltyReason: 240,
  preferredWhiteNoise: 120,
  date: 10,
  time: 5,
  questTitle: 140,
  category: 64,
  rank: 16,
  cue: 240,
  action: 240,
  fullGoal: 240,
  statType: 8,
  repeatDays: 64,
  rewardTitle: 120,
  rewardDescription: 320,
  logTitle: 160,
  logMessage: 600,
  channel: 16,
  framingType: 64,
  coachContent: 4000,
  activityTitle: 160,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;
export const TIME_PATTERN = /^(\d{2}:\d{2})?$/;
export const EMAIL_PATTERN = /^$|^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

const VALID_AVATARS = new Set([
  'avatar_shadow_monarch',
  'avatar_necromancer',
  'avatar_mage',
  'avatar_assassin',
  'avatar_knight',
]);
const VALID_RANKS = new Set<QuestRank>(['E-Rank', 'D-Rank', 'C-Rank', 'B-Rank', 'A-Rank', 'S-Rank']);
const VALID_STATS = new Set<StatType>(['STR', 'AGI', 'INT', 'VIT', 'SEN']);

function clampStr(value: string | undefined | null, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return (s || fallback).slice(0, maxLen);
}

function clampNum(value: number | undefined | null, min: number, max: number, fallback = min): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeDocId(raw: string | number): string {
  const cleaned = String(raw).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, BLUEPRINT_LIMITS.id);
  return cleaned.length > 0 && ID_PATTERN.test(cleaned) ? cleaned : `id-${Date.now()}`;
}

export function sanitizeDate(raw: string | undefined | null): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, BLUEPRINT_LIMITS.date) : '';
  return DATE_PATTERN.test(s) ? s : '';
}

export function sanitizeTime(raw: string | undefined | null): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, BLUEPRINT_LIMITS.time) : '';
  if (TIME_PATTERN.test(s)) return s;
  const parts = s.split(':');
  if (parts.length === 2) {
    const h = Number.parseInt(parts[0].replace(/\D/g, ''), 10);
    const m = Number.parseInt(parts[1].replace(/\D/g, ''), 10);
    if (!Number.isNaN(h) && h >= 0 && h <= 23 && !Number.isNaN(m) && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  return '09:00';
}

export function sanitizeEmail(raw: string | undefined | null): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, BLUEPRINT_LIMITS.playerEmail) : '';
  return EMAIL_PATTERN.test(s) ? s : '';
}

export function sanitizePlayerStatsPayload(stats: PlayerStatsEntity, ownerId: string) {
  return {
    ownerId: sanitizeDocId(ownerId),
    id: clampNum(stats.id, 1, 1000, 1),
    playerName: clampStr(stats.playerName, BLUEPRINT_LIMITS.playerName, 'Hunter'),
    playerEmail: sanitizeEmail(stats.playerEmail),
    avatarId: VALID_AVATARS.has(stats.avatarId) ? stats.avatarId : 'avatar_shadow_monarch',
    level: clampNum(Math.round(stats.level), 1, 999, 1),
    title: clampStr(stats.title, BLUEPRINT_LIMITS.title, 'E-Rank Hunter'),
    currentXp: clampNum(Math.round(stats.currentXp), 0, 100000000, 0),
    maxXp: clampNum(Math.round(stats.maxXp), 1, 100000000, 100),
    unallocatedStatPoints: clampNum(Math.round(stats.unallocatedStatPoints), 0, 100000, 0),
    strength: clampNum(Math.round(stats.strength), 0, 100000, 0),
    agility: clampNum(Math.round(stats.agility), 0, 100000, 0),
    intelligence: clampNum(Math.round(stats.intelligence), 0, 100000, 0),
    vitality: clampNum(Math.round(stats.vitality), 0, 100000, 0),
    sense: clampNum(Math.round(stats.sense), 0, 100000, 0),
    focusTokens: clampNum(Math.round(stats.focusTokens), 0, 20, 5),
    maxFocusTokens: clampNum(Math.round(stats.maxFocusTokens), 1, 20, 5),
    gold: clampNum(Math.round(stats.gold), 0, 100000000, 0),
    streakFreezesCount: clampNum(Math.round(stats.streakFreezesCount), 0, 1000, 2),
    isPenaltyActive: Boolean(stats.isPenaltyActive),
    penaltyReason: clampStr(stats.penaltyReason, BLUEPRINT_LIMITS.penaltyReason, ''),
    penaltyEndTime: clampNum(Math.round(stats.penaltyEndTime), 0, 9999999999999, 0),
    totalQuestsCompleted: clampNum(Math.round(stats.totalQuestsCompleted), 0, 10000000, 0),
    dailyThresholdPercent: clampNum(Math.round(stats.dailyThresholdPercent), 1, 100, 50),
    preferredWhiteNoise: clampStr(
      stats.preferredWhiteNoise,
      BLUEPRINT_LIMITS.preferredWhiteNoise,
      'Binaural Deep Focus Waves (432Hz)'
    ),
    hasCompletedOnboarding: Boolean(stats.hasCompletedOnboarding),
    joinedTimestamp: clampNum(Math.round(stats.joinedTimestamp), 0, 9999999999999, Date.now()),
    lastActiveTimestamp: clampNum(Math.round(stats.lastActiveTimestamp), 0, 9999999999999, Date.now()),
    lastDailyDigestDate: sanitizeDate(stats.lastDailyDigestDate),
    lastMidnightCheckDate: sanitizeDate(stats.lastMidnightCheckDate),
  };
}

export function sanitizeQuestPayload(quest: QuestEntity, ownerId: string) {
  const base: Record<string, unknown> = {
    ownerId: sanitizeDocId(ownerId),
    id: clampNum(Math.round(quest.id), 1, 999999999999999, Date.now()),
    title: clampStr(quest.title, BLUEPRINT_LIMITS.questTitle, 'Daily Quest'),
    category: clampStr(quest.category, BLUEPRINT_LIMITS.category, 'Daily Discipline'),
    rank: VALID_RANKS.has(quest.rank) ? quest.rank : 'E-Rank',
    cue: clampStr(quest.cue, BLUEPRINT_LIMITS.cue, ''),
    action: clampStr(quest.action, BLUEPRINT_LIMITS.action, ''),
    fullGoal: clampStr(quest.fullGoal, BLUEPRINT_LIMITS.fullGoal, clampStr(quest.title, BLUEPRINT_LIMITS.fullGoal, 'Daily Quest')),
    xpReward: clampNum(Math.round(quest.xpReward), 0, 10000, 40),
    goldReward: clampNum(Math.round(quest.goldReward), 0, 10000, 20),
    statType: VALID_STATS.has(quest.statType) ? quest.statType : 'VIT',
    statGain: clampNum(Math.round(quest.statGain), 0, 100, 1),
    scheduledTime: sanitizeTime(quest.scheduledTime),
    isCompleted: Boolean(quest.isCompleted),
    lastCompletedTimestamp: clampNum(Math.round(quest.lastCompletedTimestamp), 0, 9999999999999, 0),
    streakCount: clampNum(Math.round(quest.streakCount), 0, 100000, 0),
    missedCount: clampNum(Math.round(quest.missedCount), 0, 100000, 0),
    scheduledDate: sanitizeDate(quest.scheduledDate),
    repeatDays: clampStr(quest.repeatDays, BLUEPRINT_LIMITS.repeatDays, ''),
  };
  if (typeof quest.lastAwardedXp === 'number') {
    base.lastAwardedXp = clampNum(Math.round(quest.lastAwardedXp), 0, 10000, 0);
  }
  if (typeof quest.lastAwardedGold === 'number') {
    base.lastAwardedGold = clampNum(Math.round(quest.lastAwardedGold), 0, 10000, 0);
  }
  if (typeof quest.lastAwardedStatGain === 'number') {
    base.lastAwardedStatGain = clampNum(Math.round(quest.lastAwardedStatGain), 0, 100, 0);
  }
  return base;
}

export function sanitizeRewardPayload(reward: RewardEntity, ownerId: string) {
  return {
    ownerId: sanitizeDocId(ownerId),
    id: clampNum(Math.round(reward.id), 1, 999999999999999, Date.now()),
    title: clampStr(reward.title, BLUEPRINT_LIMITS.rewardTitle, 'Reward'),
    category: clampStr(reward.category, BLUEPRINT_LIMITS.category, 'Real-World Wins'),
    costGold: clampNum(Math.round(reward.costGold), 1, 1000000, 100),
    minLevelRequired: clampNum(Math.round(reward.minLevelRequired), 1, 999, 1),
    description: clampStr(reward.description, BLUEPRINT_LIMITS.rewardDescription, 'Custom reward.'),
    isClaimed: Boolean(reward.isClaimed),
    claimedTimestamp: clampNum(Math.round(reward.claimedTimestamp), 0, 9999999999999, 0),
    isUserCustom: Boolean(reward.isUserCustom),
  };
}

export function sanitizeNotificationLogPayload(log: NotificationLogEntity, ownerId: string) {
  return {
    ownerId: sanitizeDocId(ownerId),
    id: clampNum(Math.round(log.id), 1, 999999999999999, Date.now()),
    title: clampStr(log.title, BLUEPRINT_LIMITS.logTitle, 'System Notice'),
    message: clampStr(log.message, BLUEPRINT_LIMITS.logMessage, ''),
    channel: log.channel === 'Email' ? 'Email' : 'Push',
    framingType: clampStr(log.framingType, BLUEPRINT_LIMITS.framingType, 'Specificity'),
    timestamp: clampNum(Math.round(log.timestamp), 0, 9999999999999, Date.now()),
  };
}

export function sanitizeCoachMessagePayload(msg: AiMessage, ownerId: string) {
  const id = sanitizeDocId(msg.id);
  const base: Record<string, unknown> = {
    ownerId: sanitizeDocId(ownerId),
    id,
    sender: msg.sender === 'User' ? 'User' : 'System',
    content: clampStr(msg.content, BLUEPRINT_LIMITS.coachContent, '...'),
    timestamp: clampNum(Math.round(msg.timestamp), 0, 9999999999999, Date.now()),
  };
  if (typeof msg.isError === 'boolean') {
    base.isError = msg.isError;
  }
  return base;
}

export function sanitizeDungeonActivityPayload(activity: DungeonActivity, ownerId: string) {
  return {
    ownerId: sanitizeDocId(ownerId),
    id: clampNum(Math.round(activity.id), 1, 999999999999999, Date.now()),
    title: clampStr(activity.title, BLUEPRINT_LIMITS.activityTitle, 'Focus step'),
    isCompleted: Boolean(activity.isCompleted),
  };
}
