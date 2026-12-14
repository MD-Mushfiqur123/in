// One-tap "Add to Google Calendar" links — no API, no auth, nothing stored.
// Google's public TEMPLATE endpoint pre-fills the event; the user just taps Save.

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** All-day event on the given day (start-of-day ms). */
export function gcalAllDayUrl(title: string, dayMs: number): string {
  const d = new Date(dayMs);
  const start = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const end = `${next.getFullYear()}${pad2(next.getMonth() + 1)}${pad2(next.getDate())}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${start}/${end}`;
}

/** Timed event starting at startMs, lasting at least 5 minutes. */
export function gcalTimedUrl(title: string, startMs: number, minutes: number): string {
  const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmt(startMs)}/${fmt(startMs + Math.max(5, minutes) * 60000)}`;
}

export const openGcal = (url: string): void => {
  window.open(url, '_blank', 'noopener,noreferrer');
};
