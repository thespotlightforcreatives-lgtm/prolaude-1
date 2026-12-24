import { useEffect, useRef, useState } from 'react';
import { Bell, Clock, Loader2, Plus, Send, Trash2 } from 'lucide-react';
import type { AiMessage, NotificationLogEntity, StatType } from '../types';
import { BEHAVIORAL_SCIENCE_CARDS } from '../data/constants';

interface AiCoachAndScienceScreenProps {
  chatHistory: AiMessage[];
  notificationLogs: NotificationLogEntity[];
  todayDate: string;
  onAppendMessage: (msg: AiMessage) => void;
  onAcceptQuest: (title: string, time: string, stat: StatType, xp: number, gold: number) => void;
  onAcceptFocus: (title: string, mins: number) => void;
  onSimulateNotification: (channel: 'Push' | 'Email', framingType: string, todayDate: string) => void;
  onClearLogs: () => void;
}

const QUICK_PROMPTS = [
  'Suggest a quest for me at 09:00',
  'Recommend a 15-min focus session',
  'Break my task into a 2-minute micro action',
  'I am procrastinating right now — help me start',
];

const TRIGGER_BUTTONS: { label: string; channel: 'Push' | 'Email'; framingType: string }[] = [
  { label: 'Task specificity', channel: 'Push', framingType: 'Specificity' },
  { label: 'Curiosity gap', channel: 'Push', framingType: 'Curiosity Gap' },
  { label: 'Loss aversion (23.5h)', channel: 'Push', framingType: 'Loss Aversion' },
  { label: 'Nir Eyal hook', channel: 'Email', framingType: 'Nir Eyal Hook' },
  { label: 'Micro action', channel: 'Push', framingType: 'Micro Action' },
  { label: 'Identity framing', channel: 'Email', framingType: 'Identity' },
];

function parseProposals(raw: string): {
  cleanText: string;
  questProposal: { title: string; time: string; stat: StatType; xp: number; gold: number } | null;
  focusProposal: { title: string; mins: number } | null;
} {
  let cleanText = raw;
  let questProposal: { title: string; time: string; stat: StatType; xp: number; gold: number } | null = null;
  let focusProposal: { title: string; mins: number } | null = null;

  const questRegex = /\[SUGGEST_QUEST:\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*(\d+)\|\s*(\d+)\]/;
  const qMatch = cleanText.match(questRegex);
  if (qMatch) {
    const statRaw = qMatch[3].trim().toUpperCase();
    const validStats: StatType[] = ['STR', 'AGI', 'INT', 'VIT', 'SEN'];
    const stat: StatType = validStats.includes(statRaw as StatType) ? (statRaw as StatType) : 'INT';
    questProposal = {
      title: qMatch[1].trim(),
      time: qMatch[2].trim(),
      stat,
      xp: Number.parseInt(qMatch[4], 10) || 80,
      gold: Number.parseInt(qMatch[5], 10) || 50,
    };
    cleanText = cleanText.replace(qMatch[0], '').trim();
  }

  const focusRegex = /\[SUGGEST_FOCUS:\s*([^|]+)\|\s*(\d+)\]/;
  const fMatch = cleanText.match(focusRegex);
  if (fMatch) {
    focusProposal = {
      title: fMatch[1].trim(),
      mins: Number.parseInt(fMatch[2], 10) || 15,
    };
    cleanText = cleanText.replace(fMatch[0], '').trim();
  }

  return { cleanText, questProposal, focusProposal };
}

export function AiCoachAndScienceScreen({
  chatHistory,
  notificationLogs,
  todayDate,
  onAppendMessage,
  onAcceptQuest,
  onAcceptFocus,
  onSimulateNotification,
  onClearLogs,
}: AiCoachAndScienceScreenProps) {
  const [subTab, setSubTab] = useState<'coach' | 'science' | 'notifications'>('coach');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(() => new Set());
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatHistory.length, isLoading]);

  const sendMessage = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isLoading) return;

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      sender: 'User',
      content: prompt,
      timestamp: Date.now(),
    };
    onAppendMessage(userMsg);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          history: chatHistory.slice(-6).map((m) => ({
            sender: m.sender,
            content: m.content,
          })),
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        onAppendMessage({
          id: `e-${Date.now()}`,
          sender: 'System',
          content: data.error || 'Could not reach the System Coach right now. Please try again.',
          timestamp: Date.now(),
          isError: true,
        });
        return;
      }

      onAppendMessage({
        id: `s-${Date.now()}`,
        sender: 'System',
        content: data.reply,
        timestamp: Date.now(),
      });
    } catch {
      onAppendMessage({
        id: `e-${Date.now()}`,
        sender: 'System',
        content: 'Network error while contacting the coach server. Please retry.',
        timestamp: Date.now(),
        isError: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const requestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">AI Coach & Science</h1>
          <p className="text-sm text-ink-subtle mt-0.5">
            AI coaching, behavioral models, and notification trigger simulator.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface border border-line self-start sm:self-auto">
          {(
            [
              { id: 'coach', label: 'AI coach' },
              { id: 'science', label: 'Science hub' },
              { id: 'notifications', label: 'Notifications' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                subTab === t.id
                  ? 'bg-surface-elevated text-cyan-700 dark:text-cyan-300'
                  : 'text-ink-subtle hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'coach' && (
        <section className="rounded-2xl bg-surface border border-line flex flex-col min-h-[540px] max-h-[calc(100vh-14rem)]">
          <div className="px-5 py-3 border-b border-line text-xs text-ink-subtle">
            Note: The coach is AI and can make mistakes.
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {chatHistory.map((msg) => {
              const isSystem = msg.sender === 'System';
              const { cleanText, questProposal, focusProposal } = isSystem
                ? parseProposals(msg.content)
                : { cleanText: msg.content, questProposal: null, focusProposal: null };
              const isAccepted = acceptedIds.has(msg.id);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${isSystem ? 'items-start' : 'items-end'}`}
                >
                  <span className="text-[11px] font-medium text-ink-subtle">
                    {isSystem ? 'System Coach' : 'You'}
                  </span>
                  <div
                    className={`max-w-lg rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
                      msg.isError
                        ? 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-200'
                        : isSystem
                        ? 'bg-surface-elevated border-line text-ink'
                        : 'bg-cyan-500/12 border-cyan-500/35 text-ink'
                    }`}
                  >
                    {cleanText || 'Proposal ready below.'}
                  </div>

                  {questProposal && (
                    <div className="w-full max-w-sm rounded-xl bg-canvas border border-emerald-500/40 p-4 space-y-2.5">
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Suggested C-Rank quest
                      </p>
                      <div>
                        <p className="text-sm font-semibold text-ink">{questProposal.title}</p>
                        <p className="text-xs font-mono tabular-nums text-ink-subtle mt-0.5">
                          {questProposal.time} · +{questProposal.xp} XP · +{questProposal.gold} Gold · +1 {questProposal.stat}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isAccepted}
                        onClick={() => {
                          setAcceptedIds((prev) => new Set(prev).add(msg.id));
                          onAcceptQuest(
                            questProposal.title,
                            questProposal.time,
                            questProposal.stat,
                            questProposal.xp,
                            questProposal.gold
                          );
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 min-h-[40px] rounded-lg bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAccepted ? 'Added to daily quests' : 'Accept & add quest'}</span>
                      </button>
                    </div>
                  )}

                  {focusProposal && (
                    <div className="w-full max-w-sm rounded-xl bg-canvas border border-cyan-500/40 p-4 space-y-2.5">
                      <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                        Suggested focus session
                      </p>
                      <div>
                        <p className="text-sm font-semibold text-ink">{focusProposal.title}</p>
                        <p className="text-xs font-mono tabular-nums text-ink-subtle mt-0.5">
                          {focusProposal.mins} minutes
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isAccepted}
                        onClick={() => {
                          setAcceptedIds((prev) => new Set(prev).add(msg.id));
                          onAcceptFocus(focusProposal.title, focusProposal.mins);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 min-h-[40px] rounded-lg bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{isAccepted ? 'Session started' : 'Accept & start focus'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-sm text-cyan-600 dark:text-cyan-300 py-1">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Computing strategy...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-line space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendMessage(prompt)}
                  className="px-3 py-1.5 min-h-[34px] rounded-lg border border-line-strong text-xs text-ink-muted hover:border-cyan-500/60 hover:text-cyan-700 dark:hover:text-cyan-300 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask how to break down a task or get unstuck..."
                className="flex-1 rounded-xl bg-canvas border border-line-strong px-4 py-2.5 min-h-[46px] text-sm text-ink placeholder:text-ink-subtle focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                aria-label="Send message"
                className="min-w-[46px] min-h-[46px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-opacity shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>
      )}

      {subTab === 'science' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BEHAVIORAL_SCIENCE_CARDS.map((card) => (
            <article key={card.title} className="rounded-2xl bg-surface border border-line p-6 space-y-3">
              <h2 className="text-base font-semibold text-ink">{card.title}</h2>
              <p className="font-mono text-xs text-amber-600 dark:text-amber-300 py-2.5 border-y border-line">
                {card.formula}
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">{card.description}</p>
            </article>
          ))}
        </div>
      )}

      {subTab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 rounded-2xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">Notification trigger simulator</h2>
                <p className="text-sm text-ink-subtle mt-0.5">
                  Preview how psychological triggers frame alerts using your live quests and Gold balance.
                </p>
              </div>
              {notifPerm === 'default' && (
                <button
                  type="button"
                  onClick={() => void requestBrowserNotifications()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-cyan-500/40 text-xs text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 whitespace-nowrap shrink-0"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Enable alerts</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRIGGER_BUTTONS.map((btn) => (
                <button
                  key={btn.framingType}
                  type="button"
                  onClick={() => onSimulateNotification(btn.channel, btn.framingType, todayDate)}
                  className="flex items-center justify-between gap-2 px-4 py-3 min-h-[46px] rounded-xl bg-canvas border border-line-strong text-left text-sm text-ink hover:border-cyan-500/60 transition-colors"
                >
                  <span>{btn.label}</span>
                  <span className="text-xs text-ink-subtle">{btn.channel}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-surface border border-line p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">Dispatch logs</h2>
              {notificationLogs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="inline-flex items-center gap-1.5 text-xs text-ink-subtle hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear logs</span>
                </button>
              )}
            </div>

            {notificationLogs.length === 0 ? (
              <p className="text-sm text-ink-subtle py-6">
                No notifications fired yet. Choose any trigger on the left to test.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {notificationLogs.map((log) => (
                  <div key={log.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                      <span className="text-cyan-700 dark:text-cyan-300 font-medium">{log.framingType}</span>
                      <span className="font-mono tabular-nums">
                        {log.channel} · {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-ink">{log.title}</p>
                    <p className="text-sm text-ink-muted">{log.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
