import type { ItemView } from '../data/adhdData';

const pad = (n: number): string => String(n).padStart(2, '0');
const dateStamp = (d: Date): string => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const dateTime = (d: Date): string => `${dateStamp(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const escapeText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Goals that still have a date and have not been finished (including a little grace for yesterday). */
export function upcomingGoals(items: ItemView[], now = Date.now()): ItemView[] {
  return items.filter(i => i.type === 'todo' && i.status !== 'Completed' && i.dueAt !== null && i.dueAt >= now - 86_400_000);
}

/** Builds an iCalendar file: slotted goals become timed events, the rest are all-day on their due date. */
export function buildIcs(items: ItemView[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//flow.//Goals//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:flow. goals'];
  for (const it of upcomingGoals(items, now.getTime())) {
    const due = new Date(it.dueAt as number);
    lines.push('BEGIN:VEVENT', `UID:${it.id}@flow.local`, `DTSTAMP:${dateTime(now)}`);
    if (typeof it.scheduledHour === 'number') {
      const start = new Date(due);
      start.setHours(it.scheduledHour, 0, 0, 0);
      const end = new Date(start.getTime() + it.timeEstimateMin * 60_000);
      lines.push(`DTSTART:${dateTime(start)}`, `DTEND:${dateTime(end)}`);
    } else {
      const end = new Date(due);
      end.setDate(end.getDate() + 1);
      lines.push(`DTSTART;VALUE=DATE:${dateStamp(due)}`, `DTEND;VALUE=DATE:${dateStamp(end)}`);
    }
    lines.push(`SUMMARY:${escapeText(it.title)}`);
    if (it.snippet) lines.push(`DESCRIPTION:${escapeText(it.snippet)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Downloads the calendar file. Returns how many goals were included. */
export function downloadIcs(items: ItemView[]): number {
  const upcoming = upcomingGoals(items);
  if (upcoming.length === 0) return 0;
  const blob = new Blob([buildIcs(upcoming)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `flow-goals-${new Date().toISOString().slice(0, 10)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return upcoming.length;
}
