import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  sanitizeCoachMessagePayload,
  sanitizeDate,
  sanitizeDocId,
  sanitizeDungeonActivityPayload,
  sanitizeEmail,
  sanitizeNotificationLogPayload,
  sanitizePlayerStatsPayload,
  sanitizeQuestPayload,
  sanitizeRewardPayload,
  sanitizeTime,
} from '../utils/firestoreSanitize';
import type {
  AiMessage,
  DungeonActivity,
  NotificationLogEntity,
  PlayerStatsEntity,
  QuestDraft,
  QuestEntity,
  QuestRank,
  RewardEntity,
  StatType,
  ToastNotice,
} from '../types';
import {
  formatLocalDate,
  getHunterTitleForLevel,
  INITIAL_PLAYER_STATS,
  INITIAL_REWARDS,
  RANK_REWARDS,
} from '../data/constants';

const STORAGE_KEYS = {
  stats: 'levelup_player_stats_v1',
  quests: 'levelup_quests_v1',
  rewards: 'levelup_rewards_v1',
  logs: 'levelup_notification_logs_v1',
  chat: 'levelup_coach_chat_v1',
  dungeonActivities: 'levelup_dungeon_activities_v1',
};

const INITIAL_CHAT: AiMessage[] = [
  {
    id: 'welcome-msg',
    sender: 'System',
    content:
      'Describe what you are putting off and I will shrink it into a two-minute micro action or a focused session.',
    timestamp: Date.now(),
  },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function hasSavedLocalData(): boolean {
  try {
    const rawStats = window.localStorage.getItem(STORAGE_KEYS.stats);
    const rawQuests = window.localStorage.getItem(STORAGE_KEYS.quests);
    const parsedQuests = rawQuests ? (JSON.parse(rawQuests) as QuestEntity[]) : [];
    if (Array.isArray(parsedQuests) && parsedQuests.length > 0) return true;
    if (rawStats) {
      const parsedStats = JSON.parse(rawStats) as Partial<PlayerStatsEntity>;
      if (parsedStats.hasCompletedOnboarding || (parsedStats.totalQuestsCompleted ?? 0) > 0) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function isQuestLate(quest: QuestEntity, todayDate: string): boolean {
  if (!quest.scheduledTime) return false;
  if (quest.scheduledDate && quest.scheduledDate !== todayDate) return false;
  const parts = quest.scheduledTime.split(':');
  const h = Number.parseInt(parts[0]?.replace(/\D/g, '') || '', 10);
  const m = Number.parseInt(parts[1]?.replace(/\D/g, '') || '0', 10);
  if (Number.isNaN(h)) return false;
  const scheduled = new Date();
  scheduled.setHours(h, Number.isNaN(m) ? 0 : m, 0, 0);
  return Date.now() > scheduled.getTime() + 15 * 60 * 1000;
}

export function createEmptyDraft(defaultDate: string): QuestDraft {
  return {
    title: '',
    category: 'Daily Discipline',
    rank: 'E-Rank',
    cue: '',
    action: '',
    fullGoal: '',
    statType: 'VIT',
    scheduledTime: '09:00',
    scheduledDate: defaultDate,
    selectedDays: [],
  };
}

function createInitialStatsForUser(user: User): PlayerStatsEntity {
  return {
    ...INITIAL_PLAYER_STATS,
    playerName: (user.displayName || 'Hunter').slice(0, 80),
    playerEmail: sanitizeEmail(user.email),
    joinedTimestamp: Date.now(),
    lastActiveTimestamp: Date.now(),
  };
}

export function useSystemStore(user: User | null, authReady: boolean) {
  const uid = user?.uid ?? null;

  const [stats, setStats] = useState<PlayerStatsEntity>(INITIAL_PLAYER_STATS);
  const [quests, setQuests] = useState<QuestEntity[]>([]);
  const [rewards, setRewards] = useState<RewardEntity[]>(INITIAL_REWARDS);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLogEntity[]>([]);
  const [chatHistory, setChatHistory] = useState<AiMessage[]>(INITIAL_CHAT);
  const [dungeonActivities, setDungeonActivities] = useState<DungeonActivity[]>([]);
  const [questDraft, setQuestDraft] = useState<QuestDraft>(() =>
    createEmptyDraft(formatLocalDate())
  );
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [dataReady, setDataReady] = useState(false);
  const [profileExists, setProfileExists] = useState(false);
  const [localDataAvailable, setLocalDataAvailable] = useState(false);

  // Refs for fresh state access inside async callbacks without triggering writes in setState updaters
  const statsRef = useRef(stats);
  const questsRef = useRef(quests);
  const rewardsRef = useRef(rewards);
  const logsRef = useRef(notificationLogs);
  const activitiesRef = useRef(dungeonActivities);
  const profileExistsRef = useRef(profileExists);
  const firedAlertsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);
  useEffect(() => {
    questsRef.current = quests;
  }, [quests]);
  useEffect(() => {
    rewardsRef.current = rewards;
  }, [rewards]);
  useEffect(() => {
    logsRef.current = notificationLogs;
  }, [notificationLogs]);
  useEffect(() => {
    activitiesRef.current = dungeonActivities;
  }, [dungeonActivities]);
  useEffect(() => {
    profileExistsRef.current = profileExists;
  }, [profileExists]);

  const pushToast = useCallback((message: string, tone: ToastNotice['tone'] = 'cyan') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load & subscribe to Firestore when auth is ready and user is signed in
  useEffect(() => {
    if (!authReady) return;
    if (!uid || !user) {
      setStats(INITIAL_PLAYER_STATS);
      setQuests([]);
      setRewards(INITIAL_REWARDS);
      setNotificationLogs([]);
      setChatHistory(INITIAL_CHAT);
      setDungeonActivities([]);
      setProfileExists(false);
      setLocalDataAvailable(false);
      setDataReady(true);
      return;
    }

    let cancelled = false;
    setDataReady(false);
    setLocalDataAvailable(hasSavedLocalData());

    let statsLoaded = false;
    let questsLoaded = false;
    let rewardsLoaded = false;
    const markReadyIfDone = () => {
      if (!cancelled && statsLoaded && questsLoaded && rewardsLoaded) {
        setDataReady(true);
      }
    };

    const statsPath = `users/${uid}/private/stats`;
    const unsubStats = onSnapshot(
      doc(db, 'users', uid, 'private', 'stats'),
      (snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const d = snap.data();
          setProfileExists(true);
          setStats({
            ...INITIAL_PLAYER_STATS,
            id: typeof d.id === 'number' ? d.id : 1,
            playerName: typeof d.playerName === 'string' ? d.playerName : 'Hunter',
            playerEmail: typeof d.playerEmail === 'string' ? d.playerEmail : '',
            avatarId: typeof d.avatarId === 'string' ? d.avatarId : 'avatar_shadow_monarch',
            level: typeof d.level === 'number' ? d.level : 1,
            title: typeof d.title === 'string' ? d.title : 'E-Rank Hunter',
            currentXp: typeof d.currentXp === 'number' ? d.currentXp : 0,
            maxXp: typeof d.maxXp === 'number' ? d.maxXp : 100,
            unallocatedStatPoints:
              typeof d.unallocatedStatPoints === 'number' ? d.unallocatedStatPoints : 0,
            strength: typeof d.strength === 'number' ? d.strength : 0,
            agility: typeof d.agility === 'number' ? d.agility : 0,
            intelligence: typeof d.intelligence === 'number' ? d.intelligence : 0,
            vitality: typeof d.vitality === 'number' ? d.vitality : 0,
            sense: typeof d.sense === 'number' ? d.sense : 0,
            focusTokens: typeof d.focusTokens === 'number' ? d.focusTokens : 5,
            maxFocusTokens: typeof d.maxFocusTokens === 'number' ? d.maxFocusTokens : 5,
            gold: typeof d.gold === 'number' ? d.gold : 0,
            streakFreezesCount:
              typeof d.streakFreezesCount === 'number' ? d.streakFreezesCount : 2,
            isPenaltyActive: Boolean(d.isPenaltyActive),
            penaltyReason: typeof d.penaltyReason === 'string' ? d.penaltyReason : '',
            penaltyEndTime: typeof d.penaltyEndTime === 'number' ? d.penaltyEndTime : 0,
            totalQuestsCompleted:
              typeof d.totalQuestsCompleted === 'number' ? d.totalQuestsCompleted : 0,
            dailyThresholdPercent:
              typeof d.dailyThresholdPercent === 'number' ? d.dailyThresholdPercent : 50,
            preferredWhiteNoise:
              typeof d.preferredWhiteNoise === 'string'
                ? d.preferredWhiteNoise
                : INITIAL_PLAYER_STATS.preferredWhiteNoise,
            hasCompletedOnboarding: Boolean(d.hasCompletedOnboarding),
            joinedTimestamp:
              typeof d.joinedTimestamp === 'number' ? d.joinedTimestamp : Date.now(),
            lastActiveTimestamp:
              typeof d.lastActiveTimestamp === 'number' ? d.lastActiveTimestamp : Date.now(),
            lastDailyDigestDate:
              typeof d.lastDailyDigestDate === 'string' ? d.lastDailyDigestDate : '',
            lastMidnightCheckDate:
              typeof d.lastMidnightCheckDate === 'string' ? d.lastMidnightCheckDate : '',
          });
        } else {
          setProfileExists(false);
          setStats(createInitialStatsForUser(user));
        }
        statsLoaded = true;
        markReadyIfDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, statsPath);
      }
    );

    const questsPath = `users/${uid}/quests`;
    const questsQuery = query(
      collection(db, 'users', uid, 'quests'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const unsubQuests = onSnapshot(
      questsQuery,
      (snap) => {
        if (cancelled) return;
        const rows: QuestEntity[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const row: QuestEntity = {
            id: Number(d.id),
            title: String(d.title ?? ''),
            category: String(d.category ?? 'Daily Discipline'),
            rank: (d.rank as QuestRank) || 'E-Rank',
            cue: String(d.cue ?? ''),
            action: String(d.action ?? ''),
            fullGoal: String(d.fullGoal ?? ''),
            xpReward: Number(d.xpReward ?? 40),
            goldReward: Number(d.goldReward ?? 20),
            statType: (d.statType as StatType) || 'VIT',
            statGain: Number(d.statGain ?? 1),
            scheduledTime: String(d.scheduledTime ?? '09:00'),
            isCompleted: Boolean(d.isCompleted),
            lastCompletedTimestamp: Number(d.lastCompletedTimestamp ?? 0),
            streakCount: Number(d.streakCount ?? 0),
            missedCount: Number(d.missedCount ?? 0),
            scheduledDate: String(d.scheduledDate ?? ''),
            repeatDays: String(d.repeatDays ?? ''),
          };
          if (typeof d.lastAwardedXp === 'number') row.lastAwardedXp = d.lastAwardedXp;
          if (typeof d.lastAwardedGold === 'number') row.lastAwardedGold = d.lastAwardedGold;
          if (typeof d.lastAwardedStatGain === 'number') row.lastAwardedStatGain = d.lastAwardedStatGain;
          return row;
        });
        rows.sort((a, b) => b.id - a.id);
        setQuests(rows);
        questsLoaded = true;
        markReadyIfDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, questsPath);
      }
    );

    const rewardsPath = `users/${uid}/rewards`;
    const rewardsQuery = query(
      collection(db, 'users', uid, 'rewards'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubRewards = onSnapshot(
      rewardsQuery,
      (snap) => {
        if (cancelled) return;
        if (snap.empty) {
          setRewards(INITIAL_REWARDS);
        } else {
          const rows: RewardEntity[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: Number(d.id),
              title: String(d.title ?? ''),
              category: String(d.category ?? 'Real-World Wins'),
              costGold: Number(d.costGold ?? 100),
              minLevelRequired: Number(d.minLevelRequired ?? 1),
              description: String(d.description ?? ''),
              isClaimed: Boolean(d.isClaimed),
              claimedTimestamp: Number(d.claimedTimestamp ?? 0),
              isUserCustom: Boolean(d.isUserCustom),
            };
          });
          rows.sort((a, b) => a.minLevelRequired - b.minLevelRequired || a.costGold - b.costGold);
          setRewards(rows);
        }
        rewardsLoaded = true;
        markReadyIfDone();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, rewardsPath);
      }
    );

    // One-time bounded reads for secondary collections (quota-efficient)
    const loadSecondary = async () => {
      try {
        const logsSnap = await getDocs(
          query(collection(db, 'users', uid, 'notificationLogs'), where('ownerId', '==', uid), limit(50))
        );
        if (!cancelled) {
          const rows: NotificationLogEntity[] = logsSnap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: Number(d.id),
                title: String(d.title ?? ''),
                message: String(d.message ?? ''),
                channel: (d.channel === 'Email' ? 'Email' : 'Push') as 'Push' | 'Email',
                framingType: String(d.framingType ?? 'Specificity'),
                timestamp: Number(d.timestamp ?? 0),
              };
            })
            .sort((a, b) => b.timestamp - a.timestamp);
          setNotificationLogs(rows);
        }
      } catch (error) {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, `users/${uid}/notificationLogs`);
      }

      try {
        const chatSnap = await getDocs(
          query(collection(db, 'users', uid, 'coachMessages'), where('ownerId', '==', uid), limit(100))
        );
        if (!cancelled && !chatSnap.empty) {
          const rows: AiMessage[] = chatSnap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              const msg: AiMessage = {
                id: String(d.id),
                sender: d.sender === 'User' ? 'User' : 'System',
                content: String(d.content ?? ''),
                timestamp: Number(d.timestamp ?? 0),
              };
              if (typeof d.isError === 'boolean') msg.isError = d.isError;
              return msg;
            })
            .sort((a, b) => a.timestamp - b.timestamp);
          setChatHistory(rows);
        } else if (!cancelled) {
          setChatHistory(INITIAL_CHAT);
        }
      } catch (error) {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, `users/${uid}/coachMessages`);
      }

      try {
        const actSnap = await getDocs(
          query(collection(db, 'users', uid, 'dungeonActivities'), where('ownerId', '==', uid), limit(100))
        );
        if (!cancelled) {
          const rows: DungeonActivity[] = actSnap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: Number(d.id),
                title: String(d.title ?? ''),
                isCompleted: Boolean(d.isCompleted),
              };
            })
            .sort((a, b) => a.id - b.id);
          setDungeonActivities(rows);
        }
      } catch (error) {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, `users/${uid}/dungeonActivities`);
      }
    };

    void loadSecondary();

    return () => {
      cancelled = true;
      unsubStats();
      unsubQuests();
      unsubRewards();
    };
  }, [authReady, uid, user]);

  // Helper to update only changed fields on users/{uid}/private/stats
  const patchStatsRemote = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!uid || !profileExistsRef.current) return;
      const path = `users/${uid}/private/stats`;
      try {
        await updateDoc(doc(db, 'users', uid, 'private', 'stats'), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const postNotification = useCallback(
    (title: string, message: string, channel: 'Push' | 'Email', framingType: string) => {
      const log: NotificationLogEntity = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title,
        message,
        channel,
        framingType,
        timestamp: Date.now(),
      };
      setNotificationLogs((prev) => [log, ...prev].slice(0, 50));

      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(log.id);
        const path = `users/${uid}/notificationLogs/${docId}`;
        void setDoc(doc(db, 'users', uid, 'notificationLogs', docId), {
          ...sanitizeNotificationLogPayload(log, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.CREATE, path));
      }

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body: message });
        } catch {
          // ignore
        }
      }
    },
    [uid]
  );

  const evaluateDailyCutoff = useCallback(
    (todayDate: string) => {
      const prev = statsRef.current;
      if (!profileExistsRef.current || !prev.hasCompletedOnboarding) return;
      const safeToday = sanitizeDate(todayDate);
      if (!safeToday || prev.lastMidnightCheckDate === safeToday) return;

      const todayQuests = questsRef.current.filter((q) => q.scheduledDate === safeToday);
      if (todayQuests.length === 0) {
        const next = { ...prev, lastMidnightCheckDate: safeToday };
        statsRef.current = next;
        setStats(next);
        void patchStatsRemote({ lastMidnightCheckDate: safeToday });
        return;
      }

      const completed = todayQuests.filter((q) => q.isCompleted).length;
      const pct = Math.round((completed / todayQuests.length) * 100);

      if (pct < prev.dailyThresholdPercent) {
        const nextHearts = Math.max(0, prev.focusTokens - 1);
        const nextGold = Math.max(0, prev.gold - 50);
        const penaltyReason = `Missed ${prev.dailyThresholdPercent}% daily threshold (${pct}%)`.slice(0, 240);
        const penaltyEndTime = Date.now() + 15 * 60 * 1000;
        const next: PlayerStatsEntity = {
          ...prev,
          lastMidnightCheckDate: safeToday,
          gold: nextGold,
          focusTokens: nextHearts,
          isPenaltyActive: true,
          penaltyReason,
          penaltyEndTime,
        };
        statsRef.current = next;
        setStats(next);
        void patchStatsRemote({
          lastMidnightCheckDate: safeToday,
          gold: nextGold,
          focusTokens: nextHearts,
          isPenaltyActive: true,
          penaltyReason,
          penaltyEndTime,
        });
        postNotification(
          '23:59 Discipline Check Failed',
          `Completed ${pct}% (below ${prev.dailyThresholdPercent}%). -50 Gold, -1 Focus Heart, and Penalty Zone active for 15 minutes.`,
          'Push',
          'Loss Aversion'
        );
        pushToast(`Daily check: ${pct}% cleared. -50 Gold, -1 Heart, 15m Penalty Zone.`, 'crimson');
        return;
      }

      const nextGold = prev.gold + 30;
      const next: PlayerStatsEntity = {
        ...prev,
        lastMidnightCheckDate: safeToday,
        gold: nextGold,
      };
      statsRef.current = next;
      setStats(next);
      void patchStatsRemote({
        lastMidnightCheckDate: safeToday,
        gold: nextGold,
      });
      postNotification(
        '23:59 Discipline Check Passed',
        `Completed ${pct}% of today's quests! Earned +30 Gold consistency bonus.`,
        'Push',
        'Identity'
      );
      pushToast(`Daily threshold passed (${pct}%). +30 Gold bonus.`, 'emerald');
    },
    [patchStatsRemote, postNotification, pushToast]
  );

  // 30-second automated system check loop: dynamic digest + backup 23:59 + 5-min & start quest alerts
  useEffect(() => {
    if (!dataReady || !profileExists || !stats.hasCompletedOnboarding) return;

    const runCheck = () => {
      const now = new Date();
      const todayDate = formatLocalDate(now);
      const hour = now.getHours();
      const minute = now.getMinutes();
      const currentStats = statsRef.current;
      const currentQuests = questsRef.current;

      // 1. Dynamic Daily Digest (once/day at >= 08:00)
      if (hour >= 8 && currentStats.lastDailyDigestDate !== todayDate) {
        const greeting =
          hour >= 5 && hour <= 11
            ? 'Good morning'
            : hour >= 12 && hour <= 16
            ? 'Good afternoon'
            : 'Good evening';
        const periodLabel =
          hour >= 5 && hour <= 11 ? 'Morning' : hour >= 12 && hour <= 16 ? 'Afternoon' : 'Evening';
        const todayCount = currentQuests.filter(
          (q) => q.scheduledDate === todayDate && !q.isCompleted
        ).length;
        const next = { ...currentStats, lastDailyDigestDate: todayDate };
        statsRef.current = next;
        setStats(next);
        void patchStatsRemote({ lastDailyDigestDate: todayDate });
        postNotification(
          `${periodLabel} Hunter Digest`,
          `${greeting}, ${currentStats.playerName}! You have ${todayCount} active quest${todayCount === 1 ? '' : 's'} scheduled for today.`,
          'Push',
          'Specificity'
        );
      }

      // 2. Backup 23:59 threshold evaluation
      if (hour === 23 && minute >= 59 && currentStats.lastMidnightCheckDate !== todayDate) {
        evaluateDailyCutoff(todayDate);
      }

      // 3. 5-minute pre-task warning and exact start-time alerts
      const nowMs = now.getTime();
      for (const quest of currentQuests) {
        if (quest.isCompleted || quest.scheduledDate !== todayDate || !quest.scheduledTime) continue;
        const parts = quest.scheduledTime.split(':');
        const h = Number.parseInt(parts[0]?.replace(/\D/g, '') || '', 10);
        const m = Number.parseInt(parts[1]?.replace(/\D/g, '') || '0', 10);
        if (Number.isNaN(h)) continue;
        const target = new Date(now);
        target.setHours(h, Number.isNaN(m) ? 0 : m, 0, 0);
        const deltaMin = (target.getTime() - nowMs) / 60000;

        const fiveKey = `${todayDate}-${quest.id}-5min`;
        if (deltaMin > 0 && deltaMin <= 5 && !firedAlertsRef.current.has(fiveKey)) {
          firedAlertsRef.current.add(fiveKey);
          postNotification(
            `5-Min Warning: ${quest.title}`,
            `Starts at ${quest.scheduledTime}. Cue: "${quest.cue}". Micro step: "${quest.action}".`,
            'Push',
            'Micro Action'
          );
          pushToast(`5-min alert: ${quest.title}`, 'gold');
        }

        const startKey = `${todayDate}-${quest.id}-start`;
        if (deltaMin <= 0 && deltaMin >= -1 && !firedAlertsRef.current.has(startKey)) {
          firedAlertsRef.current.add(startKey);
          postNotification(
            `Quest Time: ${quest.title}`,
            `Execute your 2-minute micro action now: "${quest.action}".`,
            'Push',
            'Specificity'
          );
          pushToast(`Quest start: ${quest.title}`, 'cyan');
        }
      }
    };

    runCheck();
    const id = window.setInterval(runCheck, 30000);
    return () => window.clearInterval(id);
  }, [dataReady, evaluateDailyCutoff, patchStatsRemote, postNotification, profileExists, pushToast, stats.hasCompletedOnboarding]);

  const addQuest = useCallback(
    (payload: {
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
      xpReward?: number;
      goldReward?: number;
      statGain?: number;
    }) => {
      const defaults = RANK_REWARDS[payload.rank] ?? RANK_REWARDS['E-Rank'];
      const newQuest: QuestEntity = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: payload.title.trim().slice(0, 140),
        category: (payload.category || 'Daily Discipline').slice(0, 64),
        rank: payload.rank,
        cue: payload.cue.trim().slice(0, 240),
        action: payload.action.trim().slice(0, 240),
        fullGoal: (payload.fullGoal.trim() || payload.title.trim()).slice(0, 240),
        xpReward: payload.xpReward ?? defaults.xp,
        goldReward: payload.goldReward ?? defaults.gold,
        statType: payload.statType,
        statGain: payload.statGain ?? defaults.statGain,
        scheduledTime: sanitizeTime(payload.scheduledTime.trim() || '09:00'),
        isCompleted: false,
        lastCompletedTimestamp: 0,
        streakCount: 0,
        missedCount: 0,
        scheduledDate: sanitizeDate(payload.scheduledDate),
        repeatDays: payload.repeatDays.slice(0, 64),
      };
      const now = Date.now();
      setQuests((prev) => [newQuest, ...prev]);
      setStats((prev) => ({ ...prev, lastActiveTimestamp: now }));

      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(newQuest.id);
        const path = `users/${uid}/quests/${docId}`;
        void setDoc(doc(db, 'users', uid, 'quests', docId), {
          ...sanitizeQuestPayload(newQuest, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.CREATE, path));
        void patchStatsRemote({ lastActiveTimestamp: now });
      }
      pushToast(`Quest added: ${newQuest.title}`, 'cyan');
      return newQuest;
    },
    [patchStatsRemote, pushToast, uid]
  );

  const updateQuest = useCallback(
    (updated: QuestEntity) => {
      setQuests((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(updated.id);
        const path = `users/${uid}/quests/${docId}`;
        const sanitized = sanitizeQuestPayload(updated, uid);
        void updateDoc(doc(db, 'users', uid, 'quests', docId), {
          title: sanitized.title,
          category: sanitized.category,
          rank: sanitized.rank,
          cue: sanitized.cue,
          action: sanitized.action,
          fullGoal: sanitized.fullGoal,
          xpReward: sanitized.xpReward,
          goldReward: sanitized.goldReward,
          statType: sanitized.statType,
          statGain: sanitized.statGain,
          scheduledTime: sanitized.scheduledTime,
          scheduledDate: sanitized.scheduledDate,
          repeatDays: sanitized.repeatDays,
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.UPDATE, path));
      }
      pushToast(`Updated quest: ${updated.title}`, 'cyan');
    },
    [pushToast, uid]
  );

  const deleteQuest = useCallback(
    (id: number) => {
      setQuests((prev) => prev.filter((q) => q.id !== id));
      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(id);
        const path = `users/${uid}/quests/${docId}`;
        void deleteDoc(doc(db, 'users', uid, 'quests', docId)).catch((error) =>
          handleFirestoreError(error, OperationType.DELETE, path)
        );
      }
      pushToast('Quest removed', 'cyan');
    },
    [pushToast, uid]
  );

  const completeQuest = useCallback(
    (quest: QuestEntity) => {
      if (quest.isCompleted) return;
      const now = Date.now();
      const todayDate = formatLocalDate();
      const late = isQuestLate(quest, todayDate);
      const awardedXp = late ? Math.max(15, Math.round(quest.xpReward * 0.6)) : quest.xpReward;
      const bonusGold = Math.random() < 0.15 ? 50 : 0;
      const awardedGold = quest.goldReward + bonusGold;
      const awardedStatGain = quest.statGain;
      const nextStreak = quest.streakCount + 1;

      setQuests((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? {
                ...q,
                isCompleted: true,
                lastCompletedTimestamp: now,
                streakCount: nextStreak,
                lastAwardedXp: awardedXp,
                lastAwardedGold: awardedGold,
                lastAwardedStatGain: awardedStatGain,
              }
            : q
        )
      );

      const prevStats = statsRef.current;
      let level = prevStats.level;
      let currentXp = prevStats.currentXp + awardedXp;
      let maxXp = prevStats.maxXp;
      let unallocatedStatPoints = prevStats.unallocatedStatPoints;
      let leveledUp = false;

      while (currentXp >= maxXp) {
        currentXp -= maxXp;
        level += 1;
        maxXp = Math.round(maxXp * 1.25);
        unallocatedStatPoints += 3;
        leveledUp = true;
      }

      const nextTitle = getHunterTitleForLevel(level);
      const nextGold = prevStats.gold + awardedGold;
      const nextTotal = prevStats.totalQuestsCompleted + 1;
      const nextStrength = prevStats.strength + (quest.statType === 'STR' ? awardedStatGain : 0);
      const nextAgility = prevStats.agility + (quest.statType === 'AGI' ? awardedStatGain : 0);
      const nextIntelligence =
        prevStats.intelligence + (quest.statType === 'INT' ? awardedStatGain : 0);
      const nextVitality = prevStats.vitality + (quest.statType === 'VIT' ? awardedStatGain : 0);
      const nextSense = prevStats.sense + (quest.statType === 'SEN' ? awardedStatGain : 0);

      const nextStats: PlayerStatsEntity = {
        ...prevStats,
        level,
        title: nextTitle,
        currentXp,
        maxXp,
        unallocatedStatPoints,
        gold: nextGold,
        totalQuestsCompleted: nextTotal,
        lastActiveTimestamp: now,
        strength: nextStrength,
        agility: nextAgility,
        intelligence: nextIntelligence,
        vitality: nextVitality,
        sense: nextSense,
      };
      statsRef.current = nextStats;
      setStats(nextStats);

      if (uid && profileExistsRef.current) {
        const qDocId = sanitizeDocId(quest.id);
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid, 'quests', qDocId), {
          isCompleted: true,
          lastCompletedTimestamp: now,
          streakCount: nextStreak,
          lastAwardedXp: awardedXp,
          lastAwardedGold: awardedGold,
          lastAwardedStatGain: awardedStatGain,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid, 'private', 'stats'), {
          level,
          title: nextTitle,
          currentXp,
          maxXp,
          unallocatedStatPoints,
          gold: nextGold,
          totalQuestsCompleted: nextTotal,
          lastActiveTimestamp: now,
          strength: nextStrength,
          agility: nextAgility,
          intelligence: nextIntelligence,
          vitality: nextVitality,
          sense: nextSense,
          updatedAt: serverTimestamp(),
        });
        void batch.commit().catch((error) =>
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}/quests/${qDocId}`)
        );
      }

      const parts = [`+${awardedXp} XP${late ? ' (late 60%)' : ''}`, `+${quest.goldReward} Gold`];
      if (bonusGold > 0) parts.push(`+${bonusGold} Loot Drop!`);
      if (leveledUp) {
        pushToast(`Level up! Reached Lv ${level} (+3 stat points). ${parts.join(', ')}`, 'gold');
      } else {
        pushToast(`Cleared "${quest.title}" (${parts.join(', ')})`, bonusGold > 0 ? 'gold' : 'emerald');
      }
    },
    [pushToast, uid]
  );

  const uncompleteQuest = useCallback(
    (quest: QuestEntity) => {
      if (!quest.isCompleted) return;
      const revertXp = quest.lastAwardedXp ?? quest.xpReward;
      const revertGold = quest.lastAwardedGold ?? quest.goldReward;
      const revertStat = quest.lastAwardedStatGain ?? quest.statGain;
      const nextStreak = Math.max(0, quest.streakCount - 1);

      setQuests((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? {
                ...q,
                isCompleted: false,
                lastCompletedTimestamp: 0,
                streakCount: nextStreak,
                lastAwardedXp: undefined,
                lastAwardedGold: undefined,
                lastAwardedStatGain: undefined,
              }
            : q
        )
      );

      const prevStats = statsRef.current;
      const currentXp = Math.max(0, prevStats.currentXp - revertXp);
      const gold = Math.max(0, prevStats.gold - revertGold);
      const totalQuestsCompleted = Math.max(0, prevStats.totalQuestsCompleted - 1);
      const strength = Math.max(0, prevStats.strength - (quest.statType === 'STR' ? revertStat : 0));
      const agility = Math.max(0, prevStats.agility - (quest.statType === 'AGI' ? revertStat : 0));
      const intelligence = Math.max(
        0,
        prevStats.intelligence - (quest.statType === 'INT' ? revertStat : 0)
      );
      const vitality = Math.max(0, prevStats.vitality - (quest.statType === 'VIT' ? revertStat : 0));
      const sense = Math.max(0, prevStats.sense - (quest.statType === 'SEN' ? revertStat : 0));

      const nextStats: PlayerStatsEntity = {
        ...prevStats,
        currentXp,
        gold,
        totalQuestsCompleted,
        strength,
        agility,
        intelligence,
        vitality,
        sense,
      };
      statsRef.current = nextStats;
      setStats(nextStats);

      if (uid && profileExistsRef.current) {
        const qDocId = sanitizeDocId(quest.id);
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid, 'quests', qDocId), {
          isCompleted: false,
          lastCompletedTimestamp: 0,
          streakCount: nextStreak,
          lastAwardedXp: deleteField(),
          lastAwardedGold: deleteField(),
          lastAwardedStatGain: deleteField(),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid, 'private', 'stats'), {
          currentXp,
          gold,
          totalQuestsCompleted,
          strength,
          agility,
          intelligence,
          vitality,
          sense,
          updatedAt: serverTimestamp(),
        });
        void batch.commit().catch((error) =>
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}/quests/${qDocId}`)
        );
      }

      pushToast(`Reopened "${quest.title}"`, 'cyan');
    },
    [pushToast, uid]
  );

  const allocateStat = useCallback(
    (statType: StatType) => {
      const prev = statsRef.current;
      if (prev.unallocatedStatPoints <= 0) return;
      const unallocatedStatPoints = prev.unallocatedStatPoints - 1;
      const patch: Record<string, number> = { unallocatedStatPoints };
      if (statType === 'STR') patch.strength = prev.strength + 1;
      if (statType === 'AGI') patch.agility = prev.agility + 1;
      if (statType === 'INT') patch.intelligence = prev.intelligence + 1;
      if (statType === 'VIT') patch.vitality = prev.vitality + 1;
      if (statType === 'SEN') patch.sense = prev.sense + 1;

      const next = { ...prev, ...patch };
      statsRef.current = next;
      setStats(next);
      void patchStatsRemote(patch);
    },
    [patchStatsRemote]
  );

  const depleteHeart = useCallback(
    (reason = 'Distraction defect') => {
      const prev = statsRef.current;
      const nextHearts = Math.max(0, prev.focusTokens - 1);
      const triggersPenalty = nextHearts === 0;
      const penaltyReason = triggersPenalty ? reason.slice(0, 240) : prev.penaltyReason;
      const penaltyEndTime = triggersPenalty ? Date.now() + 10 * 60 * 1000 : prev.penaltyEndTime;
      const next: PlayerStatsEntity = {
        ...prev,
        focusTokens: nextHearts,
        isPenaltyActive: triggersPenalty ? true : prev.isPenaltyActive,
        penaltyReason,
        penaltyEndTime,
      };
      statsRef.current = next;
      setStats(next);
      void patchStatsRemote({
        focusTokens: nextHearts,
        isPenaltyActive: next.isPenaltyActive,
        penaltyReason,
        penaltyEndTime,
      });

      if (triggersPenalty) {
        pushToast('All focus hearts depleted — Penalty Zone activated', 'crimson');
      } else {
        pushToast(`Focus heart lost (${nextHearts} remaining)`, 'crimson');
      }
    },
    [patchStatsRemote, pushToast]
  );

  const clearPenalty = useCallback(() => {
    const prev = statsRef.current;
    const next: PlayerStatsEntity = {
      ...prev,
      isPenaltyActive: false,
      penaltyReason: '',
      penaltyEndTime: 0,
      focusTokens: 3, // Restores 3 Focus Hearts per spec
    };
    statsRef.current = next;
    setStats(next);
    void patchStatsRemote({
      isPenaltyActive: false,
      penaltyReason: '',
      penaltyEndTime: 0,
      focusTokens: 3,
    });
    pushToast('Penalty mission cleared. 3 Focus Hearts restored.', 'emerald');
  }, [patchStatsRemote, pushToast]);

  const useStreakRepair = useCallback(() => {
    const prev = statsRef.current;
    if (prev.streakFreezesCount <= 0) return;
    const nextCount = prev.streakFreezesCount - 1;
    const next = { ...prev, streakFreezesCount: nextCount };
    statsRef.current = next;
    setStats(next);
    void patchStatsRemote({ streakFreezesCount: nextCount });
    pushToast(
      'Streak repair token applied (note: does not retroactively edit calendar colors).',
      'cyan'
    );
  }, [patchStatsRemote, pushToast]);

  const updateProfile = useCallback(
    (name: string, avatarId: string, email: string) => {
      const cleanName = (name.trim() || 'Hunter').slice(0, 80);
      const cleanEmail = sanitizeEmail(email);
      const prev = statsRef.current;
      const next: PlayerStatsEntity = {
        ...prev,
        playerName: cleanName,
        avatarId,
        playerEmail: cleanEmail,
      };
      statsRef.current = next;
      setStats(next);

      if (uid && profileExistsRef.current) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid, 'private', 'stats'), {
          playerName: cleanName,
          avatarId,
          playerEmail: cleanEmail,
          updatedAt: serverTimestamp(),
        });
        void batch.commit().catch((error) =>
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/stats`)
        );
      }
      pushToast('Hunter profile updated', 'cyan');
    },
    [pushToast, uid]
  );

  const completeOnboarding = useCallback(
    (
      name: string,
      email: string,
      avatarId: string,
      whiteNoise: string,
      customRewards: Omit<RewardEntity, 'id' | 'isClaimed' | 'claimedTimestamp'>[]
    ) => {
      const cleanName = (name.trim() || 'Hunter').slice(0, 80);
      const cleanEmail = sanitizeEmail(email);
      const cleanNoise = whiteNoise.slice(0, 120);
      const prev = statsRef.current;
      const nextStats: PlayerStatsEntity = {
        ...prev,
        playerName: cleanName,
        playerEmail: cleanEmail,
        avatarId,
        preferredWhiteNoise: cleanNoise,
        hasCompletedOnboarding: true,
        lastActiveTimestamp: Date.now(),
      };
      statsRef.current = nextStats;
      setStats(nextStats);

      const isFirstProfile = !profileExistsRef.current;
      const baseRewards = isFirstProfile ? INITIAL_REWARDS : rewardsRef.current;
      let nextRewardId = baseRewards.reduce((m, r) => Math.max(m, r.id), 0) + 1;
      const addedRewards: RewardEntity[] = customRewards.map((r) => ({
        ...r,
        id: nextRewardId++,
        isClaimed: false,
        claimedTimestamp: 0,
      }));
      if (isFirstProfile) {
        setRewards([...addedRewards, ...INITIAL_REWARDS]);
      } else if (addedRewards.length > 0) {
        setRewards((prevR) => [...addedRewards, ...prevR]);
      }

      if (uid) {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);
        const statsRefDoc = doc(db, 'users', uid, 'private', 'stats');
        if (isFirstProfile) {
          batch.set(userRef, {
            ownerId: sanitizeDocId(uid),
            displayName: cleanName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(statsRefDoc, {
            ...sanitizePlayerStatsPayload(nextStats, uid),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          // Seed the 7 built-in rewards once on initial profile creation (<= 10 docs)
          for (const reward of INITIAL_REWARDS) {
            const rDocId = sanitizeDocId(reward.id);
            batch.set(doc(db, 'users', uid, 'rewards', rDocId), {
              ...sanitizeRewardPayload(reward, uid),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          profileExistsRef.current = true;
          setProfileExists(true);
        } else {
          batch.update(userRef, {
            displayName: cleanName,
            updatedAt: serverTimestamp(),
          });
          batch.update(statsRefDoc, {
            playerName: cleanName,
            playerEmail: cleanEmail,
            avatarId,
            preferredWhiteNoise: cleanNoise,
            hasCompletedOnboarding: true,
            lastActiveTimestamp: nextStats.lastActiveTimestamp,
            updatedAt: serverTimestamp(),
          });
        }

        for (const reward of addedRewards) {
          const rDocId = sanitizeDocId(reward.id);
          batch.set(doc(db, 'users', uid, 'rewards', rDocId), {
            ...sanitizeRewardPayload(reward, uid),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        void batch.commit().catch((error) =>
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`)
        );
      }

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission().catch(() => {});
      }
      pushToast('System profile awakened', 'emerald');
    },
    [pushToast, uid]
  );

  // Optional one-click migration from legacy localStorage to Firestore
  const importLocalData = useCallback(async () => {
    if (!uid) return;
    const localStats = loadJson<Partial<PlayerStatsEntity>>(STORAGE_KEYS.stats, {});
    const localQuests = loadJson<QuestEntity[]>(STORAGE_KEYS.quests, []);
    const localRewards = loadJson<RewardEntity[]>(STORAGE_KEYS.rewards, INITIAL_REWARDS);
    const localActivities = loadJson<DungeonActivity[]>(STORAGE_KEYS.dungeonActivities, []);

    const mergedStats: PlayerStatsEntity = {
      ...createInitialStatsForUser(user!),
      ...localStats,
      hasCompletedOnboarding: true,
      lastActiveTimestamp: Date.now(),
    };

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', uid);
    const statsDocRef = doc(db, 'users', uid, 'private', 'stats');
    const cleanName = (mergedStats.playerName || 'Hunter').slice(0, 80);

    if (!profileExistsRef.current) {
      batch.set(userRef, {
        ownerId: sanitizeDocId(uid),
        displayName: cleanName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(statsDocRef, {
        ...sanitizePlayerStatsPayload(mergedStats, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
      const sanitized = sanitizePlayerStatsPayload(mergedStats, uid);
      batch.update(statsDocRef, {
        playerName: sanitized.playerName,
        playerEmail: sanitized.playerEmail,
        avatarId: sanitized.avatarId,
        preferredWhiteNoise: sanitized.preferredWhiteNoise,
        hasCompletedOnboarding: true,
        level: sanitized.level,
        title: sanitized.title,
        currentXp: sanitized.currentXp,
        maxXp: sanitized.maxXp,
        unallocatedStatPoints: sanitized.unallocatedStatPoints,
        strength: sanitized.strength,
        agility: sanitized.agility,
        intelligence: sanitized.intelligence,
        vitality: sanitized.vitality,
        sense: sanitized.sense,
        focusTokens: sanitized.focusTokens,
        maxFocusTokens: sanitized.maxFocusTokens,
        gold: sanitized.gold,
        streakFreezesCount: sanitized.streakFreezesCount,
        isPenaltyActive: sanitized.isPenaltyActive,
        penaltyReason: sanitized.penaltyReason,
        penaltyEndTime: sanitized.penaltyEndTime,
        totalQuestsCompleted: sanitized.totalQuestsCompleted,
        dailyThresholdPercent: sanitized.dailyThresholdPercent,
        lastActiveTimestamp: sanitized.lastActiveTimestamp,
        lastDailyDigestDate: sanitized.lastDailyDigestDate,
        lastMidnightCheckDate: sanitized.lastMidnightCheckDate,
        updatedAt: serverTimestamp(),
      });
    }

    for (const q of localQuests.slice(0, 150)) {
      const qDocId = sanitizeDocId(q.id);
      batch.set(doc(db, 'users', uid, 'quests', qDocId), {
        ...sanitizeQuestPayload(q, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const r of localRewards.slice(0, 50)) {
      const rDocId = sanitizeDocId(r.id);
      batch.set(doc(db, 'users', uid, 'rewards', rDocId), {
        ...sanitizeRewardPayload(r, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const a of localActivities.slice(0, 50)) {
      const aDocId = sanitizeDocId(a.id);
      batch.set(doc(db, 'users', uid, 'dungeonActivities', aDocId), {
        ...sanitizeDungeonActivityPayload(a, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      profileExistsRef.current = true;
      setProfileExists(true);
      setStats(mergedStats);
      setLocalDataAvailable(false);
      pushToast('Local data imported to your account', 'emerald');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, [pushToast, uid, user]);

  const addReward = useCallback(
    (payload: { title: string; category: string; costGold: number; minLevelRequired: number; description: string }) => {
      const reward: RewardEntity = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: payload.title.trim().slice(0, 120),
        category: payload.category.slice(0, 64),
        costGold: Math.max(10, payload.costGold),
        minLevelRequired: Math.max(1, payload.minLevelRequired),
        description: (payload.description.trim() || 'Custom real-world reward.').slice(0, 320),
        isClaimed: false,
        claimedTimestamp: 0,
        isUserCustom: true,
      };
      setRewards((prev) => [reward, ...prev]);

      if (uid && profileExistsRef.current) {
        const rDocId = sanitizeDocId(reward.id);
        const path = `users/${uid}/rewards/${rDocId}`;
        void setDoc(doc(db, 'users', uid, 'rewards', rDocId), {
          ...sanitizeRewardPayload(reward, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.CREATE, path));
      }
      pushToast(`Reward added: ${reward.title}`, 'gold');
    },
    [pushToast, uid]
  );

  const claimReward = useCallback(
    (reward: RewardEntity) => {
      const prevStats = statsRef.current;
      if (prevStats.isPenaltyActive) {
        pushToast('Clear the Penalty Zone before redeeming rewards', 'crimson');
        return;
      }
      if (prevStats.level < reward.minLevelRequired) {
        pushToast(`Requires Hunter Level ${reward.minLevelRequired}`, 'crimson');
        return;
      }
      if (prevStats.gold < reward.costGold) {
        pushToast('Not enough Gold for this reward', 'crimson');
        return;
      }
      if (reward.isClaimed) return;

      const claimedTimestamp = Date.now();
      const nextGold = Math.max(0, prevStats.gold - reward.costGold);
      setRewards((prev) =>
        prev.map((r) => (r.id === reward.id ? { ...r, isClaimed: true, claimedTimestamp } : r))
      );
      const nextStats = { ...prevStats, gold: nextGold };
      statsRef.current = nextStats;
      setStats(nextStats);

      if (uid && profileExistsRef.current) {
        const rDocId = sanitizeDocId(reward.id);
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid, 'rewards', rDocId), {
          isClaimed: true,
          claimedTimestamp,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid, 'private', 'stats'), {
          gold: nextGold,
          updatedAt: serverTimestamp(),
        });
        void batch.commit().catch((error) =>
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}/rewards/${rDocId}`)
        );
      }

      postNotification(
        `Reward Redeemed: ${reward.title}`,
        `Spent ${reward.costGold} Gold. Enjoy your hard-earned reward!`,
        'Push',
        'Nir Eyal Hook'
      );
      pushToast(`Redeemed "${reward.title}"`, 'gold');
    },
    [postNotification, pushToast, uid]
  );

  const deleteReward = useCallback(
    (id: number) => {
      const target = rewardsRef.current.find((r) => r.id === id);
      if (!target || !target.isUserCustom) return;
      setRewards((prev) => prev.filter((r) => r.id !== id));
      if (uid && profileExistsRef.current) {
        const rDocId = sanitizeDocId(id);
        const path = `users/${uid}/rewards/${rDocId}`;
        void deleteDoc(doc(db, 'users', uid, 'rewards', rDocId)).catch((error) =>
          handleFirestoreError(error, OperationType.DELETE, path)
        );
      }
      pushToast('Reward removed', 'cyan');
    },
    [pushToast, uid]
  );

  const simulateNotification = useCallback(
    (channel: 'Push' | 'Email', framingType: string, todayDate: string) => {
      const currentQuests = questsRef.current;
      const currentStats = statsRef.current;
      const nextQuest = currentQuests.find((q) => !q.isCompleted && q.scheduledDate === todayDate);
      const questName = nextQuest?.title || 'your next daily quest';
      const microAction = nextQuest?.action || 'start with a 2-minute micro step';
      const playerName = currentStats.playerName || 'Hunter';

      let title = '';
      let message = '';
      switch (framingType) {
        case 'Specificity':
          title = `Upcoming quest: ${questName}`;
          message = `${playerName}, start with "${microAction}" when your scheduled cue fires.`;
          break;
        case 'Curiosity Gap':
          title = 'One small shift saves today';
          message = `Do you have 120 seconds right now? Finishing "${questName}" unlocks today's momentum.`;
          break;
        case 'Loss Aversion':
          title = '23.5 hours elapsed — protect your streak';
          message = 'Only 30 minutes remain before the 11:59 PM cutoff. Clear one quest to keep your discipline threshold safe.';
          break;
        case 'Nir Eyal Hook':
          title = `Daily reward waiting for ${playerName}`;
          message = `You have ${currentStats.gold} Gold banked. Clear "${questName}" to move closer to your next reward unlock.`;
          break;
        case 'Micro Action':
          title = 'Shrink the first step';
          message = `Ignore the full finish line for now. Only do this for two minutes: ${microAction}.`;
          break;
        default:
          title = `${currentStats.title} check-in`;
          message = 'Consistent builders show up on low-energy days. One cleared quest reinforces who you are becoming.';
          break;
      }

      postNotification(title, message, channel, framingType);
      pushToast(`${channel} trigger logged: ${framingType}`, 'cyan');
    },
    [postNotification, pushToast]
  );

  const clearNotificationLogs = useCallback(() => {
    const existingLogs = logsRef.current;
    setNotificationLogs([]);
    if (uid && profileExistsRef.current && existingLogs.length > 0) {
      const batch = writeBatch(db);
      for (const log of existingLogs) {
        batch.delete(doc(db, 'users', uid, 'notificationLogs', sanitizeDocId(log.id)));
      }
      void batch.commit().catch((error) =>
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}/notificationLogs`)
      );
    }
    pushToast('Notification logs cleared', 'cyan');
  }, [pushToast, uid]);

  const appendChatMessage = useCallback(
    (msg: AiMessage) => {
      setChatHistory((prev) => [...prev, msg]);
      if (uid && profileExistsRef.current) {
        const sanitized = sanitizeCoachMessagePayload(msg, uid);
        const docId = String(sanitized.id);
        const path = `users/${uid}/coachMessages/${docId}`;
        void setDoc(doc(db, 'users', uid, 'coachMessages', docId), {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.CREATE, path));
      }
    },
    [uid]
  );

  const addDungeonActivity = useCallback(
    (title: string) => {
      const clean = title.trim().slice(0, 160);
      if (!clean) return;
      const activity: DungeonActivity = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: clean,
        isCompleted: false,
      };
      setDungeonActivities((prev) => [...prev, activity]);
      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(activity.id);
        const path = `users/${uid}/dungeonActivities/${docId}`;
        void setDoc(doc(db, 'users', uid, 'dungeonActivities', docId), {
          ...sanitizeDungeonActivityPayload(activity, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.CREATE, path));
      }
    },
    [uid]
  );

  const toggleDungeonActivity = useCallback(
    (id: number) => {
      const target = activitiesRef.current.find((a) => a.id === id);
      if (!target) return;
      const nextCompleted = !target.isCompleted;
      setDungeonActivities((prev) =>
        prev.map((a) => (a.id === id ? { ...a, isCompleted: nextCompleted } : a))
      );
      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(id);
        const path = `users/${uid}/dungeonActivities/${docId}`;
        void updateDoc(doc(db, 'users', uid, 'dungeonActivities', docId), {
          isCompleted: nextCompleted,
          updatedAt: serverTimestamp(),
        }).catch((error) => handleFirestoreError(error, OperationType.UPDATE, path));
      }
    },
    [uid]
  );

  const deleteDungeonActivity = useCallback(
    (id: number) => {
      setDungeonActivities((prev) => prev.filter((a) => a.id !== id));
      if (uid && profileExistsRef.current) {
        const docId = sanitizeDocId(id);
        const path = `users/${uid}/dungeonActivities/${docId}`;
        void deleteDoc(doc(db, 'users', uid, 'dungeonActivities', docId)).catch((error) =>
          handleFirestoreError(error, OperationType.DELETE, path)
        );
      }
    },
    [uid]
  );

  const setPreferredWhiteNoise = useCallback(
    (trackTitle: string) => {
      const clean = trackTitle.slice(0, 120);
      const prev = statsRef.current;
      const next = { ...prev, preferredWhiteNoise: clean };
      statsRef.current = next;
      setStats(next);
      void patchStatsRemote({ preferredWhiteNoise: clean });
    },
    [patchStatsRemote]
  );

  const resetQuestDraft = useCallback((defaultDate: string) => {
    setQuestDraft(createEmptyDraft(defaultDate));
  }, []);

  return {
    stats,
    quests,
    rewards,
    notificationLogs,
    chatHistory,
    dungeonActivities,
    questDraft,
    setQuestDraft,
    resetQuestDraft,
    toasts,
    dismissToast,
    pushToast,
    dataReady,
    localDataAvailable,
    importLocalData,
    evaluateDailyCutoff,
    addQuest,
    updateQuest,
    deleteQuest,
    completeQuest,
    uncompleteQuest,
    allocateStat,
    depleteHeart,
    clearPenalty,
    useStreakRepair,
    updateProfile,
    completeOnboarding,
    addReward,
    claimReward,
    deleteReward,
    simulateNotification,
    clearNotificationLogs,
    appendChatMessage,
    addDungeonActivity,
    toggleDungeonActivity,
    deleteDungeonActivity,
    setPreferredWhiteNoise,
  };
}
