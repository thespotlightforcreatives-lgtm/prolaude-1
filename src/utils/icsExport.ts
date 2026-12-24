import type { QuestEntity } from '../types';

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadQuestIcs(quest: QuestEntity, playerName: string, playerEmail: string): void {
  const start = new Date();
  if (quest.scheduledDate) {
    const parts = quest.scheduledDate.split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      start.setFullYear(parts[0], parts[1] - 1, parts[2]);
    }
  }

  const timeParts = quest.scheduledTime.split(':');
  const hour = Number.parseInt(timeParts[0]?.replace(/\D/g, '') || '9', 10);
  const minute = Number.parseInt(timeParts[1]?.replace(/\D/g, '') || '0', 10);
  start.setHours(Number.isNaN(hour) ? 9 : hour, Number.isNaN(minute) ? 0 : minute, 0, 0);

  if (!quest.scheduledDate && start.getTime() < Date.now() - 5 * 60 * 1000) {
    start.setDate(start.getDate() + 1);
  }

  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const nowUtc = formatUtcTimestamp(new Date());
  const startUtc = formatUtcTimestamp(start);
  const endUtc = formatUtcTimestamp(end);
  const uid = `levelup-quest-${quest.id}-${Date.now()}@levelup.local`;

  const description = [
    `Quest Directive: ${quest.title}`,
    '',
    `If-Then Cue: ${quest.cue}`,
    `2-Min Micro Action: ${quest.action}`,
    `Objective: ${quest.fullGoal}`,
    '',
    `Category: ${quest.category} | Rank: ${quest.rank} | +${quest.xpReward} XP | +${quest.goldReward} Gold`,
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//levelUP//SoloSystem//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(`[levelUP] ${quest.title} (${quest.rank})`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'LOCATION:Focus Dungeon / Daily Quest Zone',
    'STATUS:CONFIRMED',
  ];

  if (playerEmail.trim()) {
    lines.push(
      `ATTENDEE;CN=${escapeIcsText(playerName || 'Hunter')}:mailto:${playerEmail.trim()}`
    );
  }

  lines.push(
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    'DESCRIPTION:5-minute quest reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  );

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = quest.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quest';
  anchor.href = url;
  anchor.download = `${safeName}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
