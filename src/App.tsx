import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  Heart,
  Loader2,
  MessageSquare,
  Moon,
  ShoppingBag,
  Sun,
  Timer,
  Upload,
  User,
} from 'lucide-react';
import type { AppTab, StatType } from './types';
import { RANK_REWARDS } from './data/constants';
import { useDailyClock } from './hooks/useDailyClock';
import { useSystemStore } from './hooks/useSystemStore';
import { useFirebaseAuth } from './components/FirebaseProvider';
import { AuthGateScreen } from './components/AuthGateScreen';
import { AvatarGlyph } from './components/AvatarGlyph';
import { QuestLogScreen } from './components/QuestLogScreen';
import { RemindersScreen } from './components/RemindersScreen';
import { FocusDungeonScreen } from './components/FocusDungeonScreen';
import { PlayerStatusScreen } from './components/PlayerStatusScreen';
import { RewardShopScreen } from './components/RewardShopScreen';
import { AiCoachAndScienceScreen } from './components/AiCoachAndScienceScreen';
import { OnboardingWizardModal } from './components/OnboardingWizardModal';
import { ToastStack } from './components/ToastStack';

// Exact tab order matching Android spec: Quests, Status, Reminders, Focus, Rewards, AI Coach
const NAV_ITEMS: { id: AppTab; label: string; icon: typeof CheckSquare }[] = [
  { id: 'quests', label: 'Quests', icon: CheckSquare },
  { id: 'status', label: 'Status', icon: User },
  { id: 'reminders', label: 'Reminders', icon: CalendarDays },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'rewards', label: 'Rewards', icon: ShoppingBag },
  { id: 'coach', label: 'AI Coach', icon: MessageSquare },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('quests');
  // In-memory only: defaults to dark mode and resets to dark on app restart
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [setupWizardOpen, setSetupWizardOpen] = useState(false);
  const [pendingFocusSession, setPendingFocusSession] = useState<{
    title: string;
    mins: number;
    nonce: number;
  } | null>(null);

  const dailyClock = useDailyClock();
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();
  const store = useSystemStore(user, authReady);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  // Exact 23:59:00 daily cutoff evaluation trigger driven by 1-second clock
  const { evaluateDailyCutoff } = store;
  useEffect(() => {
    if (dailyClock.isPastDailyCutoff && store.dataReady) {
      evaluateDailyCutoff(dailyClock.todayDate);
    }
  }, [dailyClock.isPastDailyCutoff, dailyClock.todayDate, evaluateDailyCutoff, store.dataReady]);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // AI suggested quest uses C-Rank defaults dated today per spec
  const handleAcceptAiQuest = useCallback(
    (title: string, time: string, stat: StatType, xp: number, gold: number) => {
      const cDefaults = RANK_REWARDS['C-Rank'];
      store.addQuest({
        title,
        category: 'AI Coach',
        rank: 'C-Rank',
        cue: `When the clock hits ${time}`,
        action: `Start the first 2 minutes of ${title}`,
        fullGoal: title,
        statType: stat,
        scheduledTime: time,
        scheduledDate: dailyClock.todayDate,
        repeatDays: '',
        xpReward: xp || cDefaults.xp,
        goldReward: gold || cDefaults.gold,
        statGain: cDefaults.statGain,
      });
    },
    [dailyClock.todayDate, store]
  );

  // AI suggested focus switches to Focus tab and loads the timer + toast
  const handleAcceptAiFocus = useCallback(
    (title: string, mins: number) => {
      setPendingFocusSession({ title, mins, nonce: Date.now() });
      setActiveTab('focus');
      store.pushToast(`Focus session loaded: ${title} (${mins}m)`, 'cyan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [store]
  );

  const handleConsumePendingFocus = useCallback(() => {
    setPendingFocusSession(null);
  }, []);

  // Auth readiness loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-6 h-6 text-cyan-500 animate-spin" />
        <p className="text-sm text-ink-subtle">Loading your Hunter profile…</p>
      </div>
    );
  }

  // Require Google Sign-In so data syncs privately per user
  if (!user) {
    return (
      <AuthGateScreen
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode((d) => !d)}
        authBusy={authBusy}
        authError={authError}
        onSignIn={() => void signInWithGoogle()}
      />
    );
  }

  // Wait for initial Firestore hydration
  if (!store.dataReady) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-6 h-6 text-cyan-500 animate-spin" />
        <p className="text-sm text-ink-subtle">Syncing your quests and stats…</p>
      </div>
    );
  }

  // Show full-screen Onboarding flow until completed
  if (!store.stats.hasCompletedOnboarding) {
    return (
      <div className="min-h-screen bg-canvas text-ink">
        {store.localDataAvailable && (
          <div className="sticky top-0 z-50 bg-surface border-b border-cyan-500/40 px-4 py-2.5 flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs text-ink">
              Previous local progress found in this browser.
            </span>
            <button
              type="button"
              onClick={() => void store.importLocalData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import local data</span>
            </button>
          </div>
        )}
        <OnboardingWizardModal
          open
          fullScreen
          stats={store.stats}
          onClose={() => {}}
          onComplete={store.completeOnboarding}
        />
        <ToastStack toasts={store.toasts} onDismiss={store.dismissToast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-line">
        <div className="px-6 py-5 border-b border-line flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelectTab('quests')}
            className="font-display text-xl font-extrabold tracking-wide text-ink whitespace-nowrap shrink-0"
          >
            LAUDE
          </button>
          <button
            type="button"
            onClick={() => setIsDarkMode((d) => !d)}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-elevated transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                    : 'text-ink-subtle hover:text-ink hover:bg-surface-elevated'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => handleSelectTab('status')}
          className="m-3 p-3.5 rounded-xl bg-surface-elevated/70 hover:bg-surface-elevated border border-line text-left transition-colors space-y-2.5"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-canvas border border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <AvatarGlyph avatarId={store.stats.avatarId} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">{store.stats.playerName}</p>
              <p className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
                Lv {store.stats.level} · {store.stats.gold}g
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1" aria-label={`${store.stats.focusTokens} focus hearts`}>
            {Array.from({ length: store.stats.maxFocusTokens }).map((_, i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < store.stats.focusTokens
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
        </button>
      </aside>

      {/* Mobile Compact Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-surface/92 backdrop-blur-md border-b border-line flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleSelectTab('quests')}
          className="font-display text-lg font-extrabold tracking-wide text-ink whitespace-nowrap shrink-0"
        >
          LAUDE
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-300">
            {store.stats.gold}g · Lv {store.stats.level}
          </span>
          <button
            type="button"
            onClick={() => setIsDarkMode((d) => !d)}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-elevated transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'quests' && (
            <QuestLogScreen
              quests={store.quests}
              stats={store.stats}
              dailyClock={dailyClock}
              draft={store.questDraft}
              onDraftChange={store.setQuestDraft}
              onResetDraft={() => store.resetQuestDraft(dailyClock.todayDate)}
              onAddQuest={store.addQuest}
              onUpdateQuest={store.updateQuest}
              onCompleteQuest={store.completeQuest}
              onUncompleteQuest={store.uncompleteQuest}
              onDeleteQuest={store.deleteQuest}
              onClearPenalty={store.clearPenalty}
              onCalendarDownloaded={(title) =>
                store.pushToast(`Downloaded calendar invite for "${title}"`, 'gold')
              }
            />
          )}

          {activeTab === 'status' && (
            <PlayerStatusScreen
              stats={store.stats}
              onAllocateStat={store.allocateStat}
              onUseStreakRepair={store.useStreakRepair}
              onUpdateProfile={store.updateProfile}
              onOpenSetupWizard={() => setSetupWizardOpen(true)}
              accountEmail={user.email}
              onSignOut={() => void signOutUser()}
              localDataAvailable={store.localDataAvailable}
              onImportLocalData={() => void store.importLocalData()}
            />
          )}

          {activeTab === 'reminders' && (
            <RemindersScreen
              quests={store.quests}
              stats={store.stats}
              dailyClock={dailyClock}
              onAddQuest={store.addQuest}
              onUpdateQuest={store.updateQuest}
              onDeleteQuest={store.deleteQuest}
              onToggleQuest={(q) => (q.isCompleted ? store.uncompleteQuest(q) : store.completeQuest(q))}
            />
          )}

          {activeTab === 'focus' && (
            <FocusDungeonScreen
              stats={store.stats}
              activities={store.dungeonActivities}
              pendingFocusSession={pendingFocusSession}
              onConsumePendingFocus={handleConsumePendingFocus}
              onDepleteHeart={store.depleteHeart}
              onClearPenalty={store.clearPenalty}
              onAddActivity={store.addDungeonActivity}
              onToggleActivity={store.toggleDungeonActivity}
              onDeleteActivity={store.deleteDungeonActivity}
              onSelectTrack={store.setPreferredWhiteNoise}
              onSessionCompleted={() =>
                store.pushToast('Focus session complete. Great discipline.', 'emerald')
              }
            />
          )}

          {activeTab === 'rewards' && (
            <RewardShopScreen
              rewards={store.rewards}
              stats={store.stats}
              onClaimReward={store.claimReward}
              onAddReward={store.addReward}
              onDeleteReward={store.deleteReward}
            />
          )}

          {activeTab === 'coach' && (
            <AiCoachAndScienceScreen
              chatHistory={store.chatHistory}
              notificationLogs={store.notificationLogs}
              todayDate={dailyClock.todayDate}
              onAppendMessage={store.appendChatMessage}
              onAcceptQuest={handleAcceptAiQuest}
              onAcceptFocus={handleAcceptAiFocus}
              onSimulateNotification={store.simulateNotification}
              onClearLogs={store.clearNotificationLogs}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (64px) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-surface/94 backdrop-blur-md border-t border-line grid grid-cols-6 items-center"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-cyan-600 dark:text-cyan-400' : 'text-ink-subtle hover:text-ink'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OnboardingWizardModal
        open={setupWizardOpen}
        stats={store.stats}
        onClose={() => setSetupWizardOpen(false)}
        onComplete={store.completeOnboarding}
      />

      <ToastStack toasts={store.toasts} onDismiss={store.dismissToast} />
    </div>
  );
}
