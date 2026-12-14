import type { Lang, Strings } from './i18n';
// (created, completed, focus sessions, mood check-ins, anchors, rest days, reviews).
import {
  ActivityEvent, CalendarCell, DATE_RANGE_LABELS, DATE_RANGE_MAX_DAYS, DateRange, DAY, DomainSegment, EnergyLevel, HOUR,
  HealthLog, HourlySlotMetric, ItemType, ItemView, SanctuaryItem, TimeSeriesPoint, WeeklyReview, endOfDay, startOfDay,
} from '../data/adhdData';

export interface Range { from: number; to: number; days: number; key: DateRange | 'day'; label: string }
export interface Bucket { from: number; to: number; label: string; subLabel: string }
export interface Trend { up: boolean; label: string; has: boolean }
export interface Kpis {
  done: number; added: number; notes: number; focusHours: number; waiting: number; inbox: number; sortedPct: number;
  doneT: Trend; notesT: Trend; focusT: Trend;
}
export type InsightKind = 'late' | 'inbox' | 'estimate' | 'peak' | 'weekday' | 'close' | 'focus' | 'energy' | 'mood';
export interface Insight { kind: InsightKind; title: string; body: string; action?: { label: string; go: 'late' | 'triage' } }

export interface HeatmapDay {
  day: number;
  label: string;
  wins: number;
  focusMin: number;
  notes: number;
  rest: boolean;
  future: boolean;
}

export interface Badge {
  id: string;
  title: string;
  desc: string;
  current: number;
  target: number;
  unlocked: boolean;
  color: string;
  icon: 'trophy' | 'flame' | 'zap' | 'clock' | 'wand' | 'heart' | 'inbox' | 'book';
}

export interface ProgressStats {
  xp: number;
  level: number;
  rank: string;
  xpInLevel: number;
  xpForNext: number;
  pct: number;
  badges: Badge[];
}

export const DAY_HOURS = [8, 10, 12, 14, 16, 18, 20, 22];

const SLOT: Record<number, [string, string]> = {
  8: ['Morning start', 'Small wins here build momentum for the rest of the day.'],
  10: ['Late morning', 'Often the clearest window. Check whether it is yours.'],
  12: ['Lunch switch', 'A natural break. Catch stray thoughts before they vanish.'],
  14: ['Afternoon dip', 'Energy usually drops. Short tasks and a visible timer help.'],
  16: ['Second wind', 'Good for finishing things started earlier.'],
  18: ['Evening reset', 'Tidy up, plan tomorrow, park open loops.'],
  20: ['Night focus', 'A quiet window for many ADHD brains. Protect sleep.'],
  22: ['Wind down', 'Put tomorrow onto paper, then rest.'],
};

export const fmtHour = (h: number): string => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);

const inRange = (at: number, r: { from: number; to: number }): boolean => at >= r.from && at <= r.to;

function top<T>(vals: Array<T | undefined>): T | null {
  const counts = new Map<T, number>();
  let best: T | null = null;
  let bestN = 0;
  for (const v of vals) {
    if (v === undefined || v === null) continue;
    const n = (counts.get(v) ?? 0) + 1;
    counts.set(v, n);
    if (n > bestN) { bestN = n; best = v; }
  }
  return best;
}

/* ---------- time ranges ---------- */
export function resolveRange(dateRange: DateRange, selectedDay: number | null, now: number): Range {
  if (selectedDay !== null) {
    const s = startOfDay(now - selectedDay * DAY);
    return {
      from: s, to: s + DAY - 1, days: 1, key: 'day',
      label: new Date(s).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }),
    };
  }
  const days = DATE_RANGE_MAX_DAYS[dateRange] + 1;
  return { from: startOfDay(now) - (days - 1) * DAY, to: endOfDay(now), days, key: dateRange, label: DATE_RANGE_LABELS[dateRange].full };
}

export function previousRange(r: Range): Range {
  const len = r.to - r.from + 1;
  return { ...r, from: r.from - len, to: r.from - 1, label: 'previous period' };
}

export function makeBuckets(range: Range): Bucket[] {
  if (range.days === 1) {
    const base = startOfDay(range.from);
    return DAY_HOURS.map((h, i) => {
      const last = i === DAY_HOURS.length - 1;
      return {
        from: i === 0 ? base : base + h * HOUR,
        to: last ? base + DAY - 1 : base + DAY_HOURS[i + 1] * HOUR - 1,
        label: fmtHour(h),
        subLabel: last ? `${fmtHour(h)} until bedtime` : `${fmtHour(h)} to ${fmtHour(DAY_HOURS[i + 1])}`,
      };
    });
  }
  if (range.days <= 31) {
    return Array.from({ length: range.days }, (_, i) => {
      const from = startOfDay(range.from) + i * DAY;
      const d = new Date(from);
      const last = i === range.days - 1;
      return {
        from, to: from + DAY - 1,
        label: range.days <= 8 ? (last ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })) : String(d.getDate()),
        subLabel: d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
      };
    });
  }
  const out: Bucket[] = [];
  const start = startOfDay(range.from);
  const short = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  for (let i = 0; i + 7 <= range.days; i += 7) {
    const from = start + i * DAY;
    out.push({ from, to: from + 7 * DAY - 1, label: short(new Date(from)), subLabel: `${short(new Date(from))} to ${short(new Date(from + 6 * DAY))}` });
  }
  return out;
}

/* ---------- chart data ---------- */
export function buildSeries(buckets: Bucket[], events: ActivityEvent[]): TimeSeriesPoint[] {
  return buckets.map(b => {
    const ev = events.filter(e => inRange(e.at, b));
    const done = ev.filter(e => e.type === 'completed');
    const added = ev.filter(e => e.type === 'created' && e.itemType === 'todo').length;
    const focus = ev.filter(e => e.type === 'focus').reduce((a, e) => a + (e.value ?? 0), 0);
    return {
      label: b.label,
      subLabel: b.subLabel,
      tasksCompleted: done.length,
      notesCaptured: ev.filter(e => e.type === 'created' && e.itemType === 'note').length,
      focusHours: Math.round((focus / 60) * 10) / 10,
      flowScore: done.length + added === 0 ? 0 : Math.round((done.length / Math.max(done.length, added)) * 100),
      dominantDomain: top(done.map(e => e.domain)) ?? ('Quick Capture' as DomainSegment),
      peakEnergy: top(done.map(e => e.energy)) ?? ('Low Spoon' as EnergyLevel),
    };
  });
}

export function buildHourly(events: ActivityEvent[]): HourlySlotMetric[] {
  const sessions = events.filter(e => e.type === 'focus' && (e.value ?? 0) > 0);
  const globalAvg = sessions.length ? Math.round(sessions.reduce((a, e) => a + (e.value ?? 0), 0) / sessions.length) : 0;
  const byHour = new Map<number, ActivityEvent[]>();
  for (const e of events) {
    const h = new Date(e.at).getHours();
    const list = byHour.get(h) ?? [];
    list.push(e);
    byHour.set(h, list);
  }
  return DAY_HOURS.map(h => {
    const ev = byHour.get(h) ?? [];
    const done = ev.filter(e => e.type === 'completed');
    const s = ev.filter(e => e.type === 'focus' && (e.value ?? 0) > 0);
    return {
      hour: h,
      label: fmtHour(h),
      windowTitle: SLOT[h][0],
      adhdStateNote: SLOT[h][1],
      completedCount: done.length,
      notesCount: ev.filter(e => e.type === 'created' && e.itemType === 'note').length,
      avgFocusMinutes: s.length ? Math.round(s.reduce((a, e) => a + (e.value ?? 0), 0) / s.length) : globalAvg,
      dominantEnergy: top(done.map(e => e.energy)) ?? ('Low Spoon' as EnergyLevel),
    };
  });
}

/** 12-week calendar heatmap of real activity (wins, focus, notes, rest days). */
export function buildHeatmap(events: ActivityEvent[], now: number, weeks = 12): HeatmapDay[][] {
  const today = startOfDay(now);
  const dow = new Date(today).getDay(); // 0=Sun..6=Sat
  const endSun = today + (6 - dow) * DAY;
  const totalDays = weeks * 7;
  const firstDay = endSun - (totalDays - 1) * DAY;

  const byDay = new Map<number, { wins: number; focusMin: number; notes: number; rest: boolean }>();
  for (const e of events) {
    if (e.at < firstDay) continue;
    const d = startOfDay(e.at);
    const cell = byDay.get(d) ?? { wins: 0, focusMin: 0, notes: 0, rest: false };
    if (e.type === 'completed') cell.wins += 1;
    else if (e.type === 'focus') cell.focusMin += e.value ?? 0;
    else if (e.type === 'created' && e.itemType === 'note') cell.notes += 1;
    else if (e.type === 'rest') cell.rest = true;
    byDay.set(d, cell);
  }

  const grid: HeatmapDay[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatmapDay[] = [];
    for (let r = 0; r < 7; r++) {
      const day = firstDay + (w * 7 + r) * DAY;
      const cell = byDay.get(day);
      col.push({
        day,
        label: new Date(day).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
        wins: cell?.wins ?? 0,
        focusMin: cell?.focusMin ?? 0,
        notes: cell?.notes ?? 0,
        rest: cell?.rest ?? false,
        future: day > today,
      });
    }
    grid.push(col);
  }
  return grid;
}

/* ---------- KPIs ---------- */
function trend(cur: number, prev: number): Trend {
  // Only make a claim when both periods have data. An empty comparison gets no chip at all.
  if (prev === 0) return { up: cur > 0, label: '', has: false };
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return { up: true, label: 'No change', has: true };
  return { up: pct > 0, label: `${pct > 0 ? '+' : '−'}${Math.abs(pct)}% vs previous`, has: true };
}

export function buildKpis(events: ActivityEvent[], range: Range, views: ItemView[]): Kpis {
  const prev = previousRange(range);
  const count = (type: ActivityEvent['type'], itemType: ItemType | null, r: Range): number =>
    events.filter(e => e.type === type && (itemType === null || e.itemType === itemType) && inRange(e.at, r)).length;
  const minutes = (r: Range): number => events.filter(e => e.type === 'focus' && inRange(e.at, r)).reduce((a, e) => a + (e.value ?? 0), 0);
  const done = count('completed', null, range);
  const notes = count('created', 'note', range);
  const focusMin = minutes(range);
  const inbox = views.filter(v => v.type === 'note' && v.status === 'Brain Dump').length;
  const filed = views.filter(v => v.type === 'note' && v.status === 'Filed').length;
  return {
    done,
    added: count('created', 'todo', range),
    notes,
    focusHours: Math.round((focusMin / 60) * 10) / 10,
    waiting: views.filter(v => v.status !== 'Completed' && (v.stale || v.status === 'Brain Dump')).length,
    inbox,
    sortedPct: inbox + filed === 0 ? 0 : Math.round((filed / (inbox + filed)) * 100),
    doneT: trend(done, count('completed', null, prev)),
    notesT: trend(notes, count('created', 'note', prev)),
    focusT: trend(Math.round(focusMin), Math.round(minutes(prev))),
  };
}

/* ---------- streaks (rest-day protected!), anchors, mood ---------- */
export function winDays(events: ActivityEvent[]): Set<number> {
  const s = new Set<number>();
  for (const e of events) if (e.type === 'completed') s.add(startOfDay(e.at));
  return s;
}

export function restDays(events: ActivityEvent[]): Set<number> {
  const s = new Set<number>();
  for (const e of events) if (e.type === 'rest' || (e.type === 'freeze' && !e.ref)) s.add(startOfDay(e.at));
  return s;
}

/** Streak-freeze tokens: earn one per 7-day streak milestone, spend one to cover a missed day. */
export function freezeTokens(events: ActivityEvent[], now: number): { earned: number; used: number; available: number } {
  const wins = winDays(events);
  const rests = new Set<number>();
  for (const e of events) if (e.type === 'rest') rests.add(startOfDay(e.at));
  const best = bestStreak(wins, rests);
  const earned = Math.min(5, Math.floor(best / 7));
  const used = events.filter(e => e.type === 'freeze').length;
  void now;
  return { earned, used, available: Math.max(0, earned - used) };
}

export function startOfWeek(ts: number): number {
  const d = new Date(startOfDay(ts));
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return d.getTime();
}

export interface HabitDay { day: number; done: boolean; frozen: boolean; future: boolean }
export interface HabitStat {
  current: number;
  best: number;
  weekCount: number;
  target: number;
  total: number;
  last30: HabitDay[];
  weekDone: boolean[];
}

export function habitStats(events: ActivityEvent[], anchors: { id: string; targetPerWeek?: number }[], now: number): { weekStart: number; byRef: Record<string, HabitStat> } {
  const today = startOfDay(now);
  const weekStart = startOfWeek(now);
  const daysBy = new Map<string, Set<number>>();
  const shieldBy = new Map<string, Set<number>>();
  for (const e of events) {
    if (!e.ref) continue;
    if (e.type === 'habit') {
      const s = daysBy.get(e.ref) ?? new Set<number>();
      s.add(startOfDay(e.at));
      daysBy.set(e.ref, s);
    } else if (e.type === 'freeze') {
      const s = shieldBy.get(e.ref) ?? new Set<number>();
      s.add(startOfDay(e.at) - DAY);
      shieldBy.set(e.ref, s);
    }
  }
  const byRef: Record<string, HabitStat> = {};
  const refs = new Set<string>([...anchors.map(a => a.id), ...daysBy.keys(), ...shieldBy.keys()]);
  for (const ref of refs) {
    const days = daysBy.get(ref) ?? new Set<number>();
    const shield = shieldBy.get(ref) ?? new Set<number>();
    const anchor = anchors.find(a => a.id === ref);
    const target = Math.min(7, Math.max(1, anchor?.targetPerWeek ?? 7));

    let d = today;
    if (!days.has(d)) d -= DAY;
    let n = 0;
    let fr = 0;
    let steps = 0;
    while (steps++ < 3660) {
      if (days.has(d)) { n += 1; fr = 0; }
      else if (shield.has(d) && fr < 2) { fr += 1; }
      else break;
      d -= DAY;
    }

    let run = 0;
    let best = 0;
    fr = 0;
    const first = Math.min(...days, ...shield, today);
    for (let x = first; x <= today; x += DAY) {
      if (days.has(x)) { run += 1; fr = 0; best = Math.max(best, run); }
      else if (shield.has(x) && fr < 2) { fr += 1; }
      else { run = 0; fr = 0; }
    }

    const weekDone: boolean[] = [];
    let weekCount = 0;
    for (let i = 0; i < 7; i += 1) {
      const day = weekStart + i * DAY;
      const on = days.has(day) && day <= today;
      weekDone.push(on);
      if (on) weekCount += 1;
    }

    const last30: HabitDay[] = [];
    for (let i = 29; i >= 0; i -= 1) {
      const day = today - i * DAY;
      last30.push({ day, done: days.has(day), frozen: shield.has(day) && !days.has(day), future: false });
    }

    byRef[ref] = { current: n, best, weekCount, target, total: days.size, last30, weekDone };
  }
  return { weekStart, byRef };
}

export function isRestToday(events: ActivityEvent[], now: number): boolean {
  const t = startOfDay(now);
  return events.some(e => e.type === 'rest' && startOfDay(e.at) === t);
}

/** Streak counts consecutive win days; rest days act as compassionate bridges without breaking the flame. */
export function streakFromDays(wins: Set<number>, now: number, rests: Set<number> = new Set()): number {
  let d = startOfDay(now);
  if (!wins.has(d) && !rests.has(d)) d -= DAY;
  let n = 0;
  let steps = 0;
  while ((wins.has(d) || rests.has(d)) && steps < 3660) {
    if (wins.has(d)) n += 1;
    d -= DAY;
    steps += 1;
  }
  return n;
}

export function bestStreak(wins: Set<number>, rests: Set<number> = new Set()): number {
  const all = [...new Set([...wins, ...rests])].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let prev = NaN;
  for (const d of all) {
    if (d - prev !== DAY) run = 0;
    if (wins.has(d)) run += 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}

export function doneByDay(events: ActivityEvent[], now: number): Record<number, number> {
  const today = startOfDay(now);
  const out: Record<number, number> = {};
  for (const e of events) {
    if (e.type !== 'completed' || e.at < today - 6 * DAY || e.at > now) continue;
    const d = Math.round((today - startOfDay(e.at)) / DAY);
    out[d] = (out[d] ?? 0) + 1;
  }
  return out;
}

export function restByDay(events: ActivityEvent[], now: number): Record<number, boolean> {
  const today = startOfDay(now);
  const out: Record<number, boolean> = {};
  for (const e of events) {
    if (e.type !== 'rest' || e.at < today - 6 * DAY || e.at > now + DAY) continue;
    const d = Math.round((today - startOfDay(e.at)) / DAY);
    if (d >= 0 && d <= 6) out[d] = true;
  }
  return out;
}

export function anchorStats(events: ActivityEvent[], now: number): { doneToday: Set<string>; streaks: Record<string, number> } {
  const today = startOfDay(now);
  const byRef = new Map<string, Set<number>>();
  for (const e of events) {
    if (e.type !== 'habit' || !e.ref) continue;
    const s = byRef.get(e.ref) ?? new Set<number>();
    s.add(startOfDay(e.at));
    byRef.set(e.ref, s);
  }
  const doneToday = new Set<string>();
  const streaks: Record<string, number> = {};
  byRef.forEach((days, ref) => {
    if (days.has(today)) doneToday.add(ref);
    streaks[ref] = streakFromDays(days, now);
  });
  return { doneToday, streaks };
}

export function moodToday(events: ActivityEvent[], now: number): number | null {
  let m: number | null = null;
  for (const e of events) if (e.type === 'mood' && e.at >= startOfDay(now) && typeof e.value === 'number') m = e.value;
  return m;
}

export function moodWeek(events: ActivityEvent[], now: number): Array<{ day: number; mood: number | null }> {
  const today = startOfDay(now);
  const map = new Map<number, number>();
  for (const e of events) if (e.type === 'mood' && typeof e.value === 'number') map.set(startOfDay(e.at), e.value);
  return Array.from({ length: 7 }, (_, i) => {
    const day = today - (6 - i) * DAY;
    const m = map.get(day);
    return { day, mood: m === undefined ? null : Math.min(4, Math.max(0, Math.round(m))) };
  });
}

/* ---------- Real XP, Pip Flying Ranks & Unlockable Badges ---------- */
const RANKS = [
  'Cozy Hatchling', 'Cloud Hopper', 'Breeze Glider', 'Sun Chaser', 'Sky Navigator',
  'Flow Pilot', 'Calm Captain', 'Horizon Ace', 'Star Voyager', 'Aurora Legend',
];

export function buildProgress(events: ActivityEvent[], views: ItemView[], reviews: WeeklyReview[], now: number): ProgressStats {
  let xp = 0;
  let wins = 0;
  let focusMin = 0;
  let shrinks = 0;
  let selfCare = 0;
  let filedOrConverted = 0;
  let notesCaptured = 0;

  for (const e of events) {
    if (e.type === 'completed') { xp += 25; wins += 1; }
    else if (e.type === 'focus') { const m = e.value ?? 0; xp += m * 2; focusMin += m; }
    else if (e.type === 'habit') { xp += 10; selfCare += 1; }
    else if (e.type === 'mood') { xp += 5; selfCare += 1; }
    else if (e.type === 'breathe') { xp += 12; selfCare += 1; }
    else if (e.type === 'rest') { xp += 10; selfCare += 1; }
    else if (e.type === 'shrink') { xp += 10; shrinks += 1; }
    else if (e.type === 'filed' || e.type === 'converted') { xp += 8; filedOrConverted += 1; }
    else if (e.type === 'review') { xp += 40; }
    else if (e.type === 'bodydouble') { xp += (e.value ?? 0) * 2; focusMin += e.value ?? 0; }
    else if (e.type === 'dumpsprint') { xp += 15 + (e.value ?? 0) * 3; }
    else if (e.type === 'transition') { xp += 6; selfCare += 1; }
    else if (e.type === 'dopamine') { xp += 8; selfCare += 1; }
    else if (e.type === 'shuffle') { xp += 3; }
    else if (e.type === 'challenge' || e.type === 'quest') { xp += e.value ?? 0; }
    else if (e.type === 'shop') { xp -= e.value ?? 0; }
    else if (e.type === 'water' || e.type === 'move' || e.type === 'meds' || e.type === 'sleep') { xp += 8; selfCare += 1; }
    else if (e.type === 'created' && e.itemType === 'note') { xp += 5; notesCaptured += 1; }
  }

  const perLevel = 150;
  const level = Math.floor(xp / perLevel) + 1;
  const xpInLevel = xp % perLevel;
  const rank = RANKS[Math.min(RANKS.length - 1, level - 1)];

  const wDays = winDays(events);
  const rDays = restDays(events);
  const best = bestStreak(wDays, rDays);
  const currentInbox = views.filter(v => v.type === 'note' && v.status === 'Brain Dump').length;
  const inboxZeroAchieved = filedOrConverted > 0 && currentInbox === 0;
  const anchorStreaks = habitStats(events, [], now).byRef;
  const maxAnchorStreak = Math.max(0, ...Object.values(anchorStreaks).map(s => s.current));
  const challengeClaimed = events.some(e => e.type === 'challenge');

  const badges: Badge[] = [
    { id: 'first-win', title: 'First Spark', desc: 'Complete your very first goal', current: Math.min(wins, 1), target: 1, unlocked: wins >= 1, color: '#2BB673', icon: 'trophy' },
    { id: 'streak-3', title: '3-Day Flame', desc: 'Keep a 3-day win streak (rest days count!)', current: Math.min(best, 3), target: 3, unlocked: best >= 3, color: '#FF6B2C', icon: 'flame' },
    { id: 'deep-diver', title: 'Deep Diver', desc: 'Log 60 minutes in focus timer sessions', current: Math.min(focusMin, 60), target: 60, unlocked: focusMin >= 60, color: '#3B82F6', icon: 'clock' },
    { id: 'spark-catcher', title: 'Brain Catcher', desc: 'Park 5 fleeting notes before they vanish', current: Math.min(notesCaptured, 5), target: 5, unlocked: notesCaptured >= 5, color: '#E9A800', icon: 'zap' },
    { id: 'task-shrinker', title: 'Task Shrinker', desc: 'Use “Shrink it” to make an overwhelming goal tiny', current: Math.min(shrinks, 1), target: 1, unlocked: shrinks >= 1, color: '#A855F7', icon: 'wand' },
    { id: 'self-care', title: 'Kind to Yourself', desc: 'Log 5 anchors, mood checks, breaths, or rest days', current: Math.min(selfCare, 5), target: 5, unlocked: selfCare >= 5, color: '#EC4899', icon: 'heart' },
    { id: 'inbox-zero', title: 'Inbox Clear', desc: 'Triage your notes all the way to inbox zero', current: inboxZeroAchieved ? 1 : 0, target: 1, unlocked: inboxZeroAchieved, color: '#2E8FF0', icon: 'inbox' },
    { id: 'weekly-reflector', title: 'Weekly Pilot', desc: 'Save your first Weekly Review reflection', current: Math.min(reviews.length, 1), target: 1, unlocked: reviews.length >= 1, color: '#FF8A4C', icon: 'book' },
    { id: 'habit-flame', title: 'Habit Flame', desc: 'Keep any daily anchor alive for 7 days straight', current: Math.min(maxAnchorStreak, 7), target: 7, unlocked: maxAnchorStreak >= 7, color: '#8BD17C', icon: 'flame' },
    { id: 'week-warrior', title: 'Week Warrior', desc: 'Claim your first weekly challenge reward', current: challengeClaimed ? 1 : 0, target: 1, unlocked: challengeClaimed, color: '#FFC531', icon: 'trophy' },
  ];

  // Touch `now` lightly so signature stays consistent if future time-window badges are added
  void now;
  return { xp, level, rank, xpInLevel, xpForNext: perLevel, pct: Math.round((xpInLevel / perLevel) * 100), badges };
}

/* ---------- insights: plain-language findings, only when the data supports them ---------- */
export function buildInsights(events: ActivityEvent[], views: ItemView[], range: Range, t?: Strings, lang: Lang = 'en'): Insight[] {
  const out: Insight[] = [];
  const inR = events.filter(e => inRange(e.at, range));
  const done = inR.filter(e => e.type === 'completed');

  const late = views.filter(v => v.type === 'todo' && v.status !== 'Completed' && v.late);
  if (late.length > 0) {
    out.push({
      kind: 'late',
      title: t ? t.inLate(late.length) : (late.length === 1 ? '1 goal is past its day' : `${late.length} goals are past their day`),
      body: t ? t.inLateBody : 'Not a failure, just a plan that was too big. Move them to tomorrow, or shrink them.',
      action: { label: t ? t.inShowThem : 'Show them', go: 'late' },
    });
  }

  const inbox = views.filter(v => v.type === 'note' && v.status === 'Brain Dump');
  if (inbox.length >= 3) {
    out.push({
      kind: 'inbox',
      title: t ? t.inInbox(inbox.length) : `${inbox.length} thoughts are waiting in your inbox`,
      body: t ? t.inInboxBody : 'Two minutes of triage clears it: one note at a time, three buttons.',
      action: { label: t ? t.inTriage : 'Triage now', go: 'triage' },
    });
  }

  const measured = views.filter(v => v.type === 'todo' && v.status === 'Completed' && v.focusMinutesLogged > 0 && v.timeEstimateMin > 0);
  if (measured.length >= 4) {
    const ratio = measured.reduce((a, v) => a + v.focusMinutesLogged, 0) / measured.reduce((a, v) => a + v.timeEstimateMin, 0);
    if (ratio >= 1.25) {
      out.push({ kind: 'estimate', title: t ? t.inEstUp(ratio.toFixed(1)) : `Things take you about ${ratio.toFixed(1)}× longer than you guess`, body: t ? t.inEstUpBody : 'That is time blindness, not laziness. When you plan, add half again.' });
    } else if (ratio <= 0.8) {
      out.push({ kind: 'estimate', title: t ? t.inEstDown(String(Math.round((1 - ratio) * 100))) : `You finish faster than you plan, by about ${Math.round((1 - ratio) * 100)}%`, body: t ? t.inEstDownBody : 'Your estimates are safely generous. Keep planning that way.' });
    }
  }

  if (done.length >= 6) {
    const byHour = new Map<number, number>();
    for (const e of done) {
      const h = new Date(e.at).getHours();
      byHour.set(h, (byHour.get(h) ?? 0) + 1);
    }
    const [hour, n] = [...byHour.entries()].sort((a, b) => b[1] - a[1])[0];
    out.push({
      kind: 'peak',
      title: t ? t.inPeak(lang === 'en' ? fmtHour(hour) : `${hour}:00`) : `You finish the most around ${fmtHour(hour)}`,
      body: t ? t.inPeakBody(String(Math.round((n / done.length) * 100))) : `${Math.round((n / done.length) * 100)}% of your wins in this period land in that hour. Put the hardest goal there and guard it.`,
    });
  }

  if (range.days >= 21 && done.length >= 14) {
    const byDow = new Map<number, number>();
    for (const e of done) {
      const w = new Date(e.at).getDay();
      byDow.set(w, (byDow.get(w) ?? 0) + 1);
    }
    const [w] = [...byDow.entries()].sort((a, b) => b[1] - a[1])[0];
    const weekdays: Record<Lang, string[]> = {
      en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      ru: ['\u0432\u043e\u0441\u043a\u0440\u0435\u0441\u0435\u043d\u044c\u0435', '\u043f\u043e\u043d\u0435\u0434\u0435\u043b\u044c\u043d\u0438\u043a', '\u0432\u0442\u043e\u0440\u043d\u0438\u043a', '\u0441\u0440\u0435\u0434\u0430', '\u0447\u0435\u0442\u0432\u0435\u0440\u0433', '\u043f\u044f\u0442\u043d\u0438\u0446\u0430', '\u0441\u0443\u0431\u0431\u043e\u0442\u0430'],
      bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
    };
    const name = weekdays[lang][w];
    out.push({ kind: 'weekday', title: t ? t.inWeekday(name) : `${name}s are your strongest day`, body: t ? t.inWeekdayBody(name) : `More wins land on a ${name} than on any other day. Schedule the hard thing then.` });
  }

  const added = inR.filter(e => e.type === 'created' && e.itemType === 'todo').length;
  if (range.days >= 7 && added + done.length >= 8) {
    out.push({
      kind: 'close',
      title: t ? t.inAdded(added, done.length) : `You added ${added} goals and finished ${done.length}`,
      body: done.length >= added
        ? (t ? t.inAddedBody1 : 'You are clearing faster than you are adding, so the list is shrinking.')
        : (t ? t.inAddedBody2 : 'Finishing about as many as you add keeps the list from snowballing.'),
    });
  }

  const sessions = inR.filter(e => e.type === 'focus' && (e.value ?? 0) > 0);
  if (sessions.length >= 3) {
    const avg = Math.round(sessions.reduce((a, e) => a + (e.value ?? 0), 0) / sessions.length);
    out.push({ kind: 'focus', title: t ? t.inFocus(avg) : `Your focus sweet spot is about ${avg} minutes`, body: t ? t.inFocusBody(sessions.length) : `That is your average session across ${sessions.length} sits. Start the timer there.` });
  }

  if (done.length >= 8) {
    const e = top(done.map(x => x.energy));
    const n = done.filter(x => x.energy === e).length;
    if (e && n / done.length >= 0.5) {
      out.push({ kind: 'energy', title: t ? t.inEnergy(String(Math.round((n / done.length) * 100)), e.toLowerCase()) : `${Math.round((n / done.length) * 100)}% of your wins are ${e.toLowerCase()} tasks`, body: t ? t.inEnergyBody : 'Lead with easy wins to spark momentum, then take one bigger thing.' });
    }
  }

  const moodDays = new Map<number, number>();
  const winCount = new Map<number, number>();
  for (const e of events) {
    const d = startOfDay(e.at);
    if (e.type === 'mood' && typeof e.value === 'number') moodDays.set(d, e.value);
    if (e.type === 'completed') winCount.set(d, (winCount.get(d) ?? 0) + 1);
  }
  let hi = 0, hiN = 0, lo = 0, loN = 0;
  moodDays.forEach((m, d) => {
    const w = winCount.get(d) ?? 0;
    if (m >= 3) { hi += w; hiN += 1; } else if (m <= 1) { lo += w; loN += 1; }
  });
  if (hiN >= 3 && loN >= 2 && hi / hiN > lo / loN && lo > 0) {
    out.push({ kind: 'mood', title: t ? t.inMood((hi / hiN / (lo / loN)).toFixed(1)) : `On good days you finish ${(hi / hiN / (lo / loN)).toFixed(1)}× more`, body: t ? t.inMoodBody : 'Checking in helps you see it coming. Keep tapping a face each day.' });
  }

  return out.slice(0, 4);
}

/* ---------- Calendar (month grid built from real activity) ---------- */
export function buildCalendar(
  events: ActivityEvent[],
  health: HealthLog[],
  views: ItemView[],
  now: number,
  anchor: { year: number; month: number },
): CalendarCell[][] {
  const first = new Date(anchor.year, anchor.month, 1);
  const today = startOfDay(now);

  const wins = new Map<number, number>();
  const focus = new Map<number, number>();
  const rest = new Set<number>();
  for (const e of events) {
    const d = startOfDay(e.at);
    if (e.type === 'completed') wins.set(d, (wins.get(d) ?? 0) + 1);
    else if (e.type === 'focus') focus.set(d, (focus.get(d) ?? 0) + (e.value ?? 0));
    else if (e.type === 'rest') rest.add(d);
  }
  const byDay = new Map<number, HealthLog>();
  for (const h of health) byDay.set(h.day, h);
  const scheduled = new Map<number, number>();
  for (const v of views) {
    if (v.type !== 'todo' || v.status === 'Completed' || v.dueAt === null) continue;
    const d = startOfDay(v.dueAt);
    scheduled.set(d, (scheduled.get(d) ?? 0) + 1);
  }

  const weeks: CalendarCell[][] = [];
  const last = new Date(anchor.year, anchor.month + 1, 0).getDate();
  const total = Math.ceil((first.getDay() + last) / 7) * 7;
  for (let i = 0; i < total; i++) {
    const d = new Date(anchor.year, anchor.month, 1 - first.getDay() + i);
    const day = d.getTime();
    const h = byDay.get(day);
    const w = i % 7 === 0;
    if (w) weeks.push([]);
    weeks[weeks.length - 1].push({
      day,
      inMonth: d.getMonth() === anchor.month,
      isToday: day === today,
      wins: wins.get(day) ?? 0,
      focusMin: focus.get(day) ?? 0,
      rest: rest.has(day),
      water: h?.water ?? null,
      sleepHours: h?.sleepHours ?? null,
      moveMin: h?.moveMin ?? null,
      energy: h?.energy ?? null,
      scheduled: scheduled.get(day) ?? 0,
      hasHealth: !!h,
    });
  }
  return weeks;
}

/** Health for the last `days` days, oldest first. */
export interface HealthDay {
  day: number;
  wins: number;
  water: number | null;
  sleepHours: number | null;
  moveMin: number | null;
  outsideMin: number | null;
}

export function healthSeries(events: ActivityEvent[], health: HealthLog[], now: number, days: number): HealthDay[] {
  const today = startOfDay(now);
  const byDay = new Map<number, HealthLog>();
  for (const h of health) byDay.set(h.day, h);
  const wins = new Map<number, number>();
  for (const e of events) if (e.type === 'completed') wins.set(startOfDay(e.at), (wins.get(startOfDay(e.at)) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today);
    const day = date.setDate(date.getDate() - (days - 1 - i));
    const h = byDay.get(day);
    return {
      day,
      wins: wins.get(day) ?? 0,
      water: h?.water ?? null,
      sleepHours: h?.sleepHours ?? null,
      moveMin: h?.moveMin ?? null,
      outsideMin: h?.outsideMin ?? null,
    };
  });
}

/**
 * Does sleep line up with wins? Compares wins on days after >= goal sleep vs. below.
 * Only returns a finding when there are enough days of each to be meaningful.
 */
export function sleepFinding(series: HealthDay[], sleepGoal: number): { title: string; body: string } | null {
  const well = series.filter(d => d.sleepHours !== null && d.sleepHours >= sleepGoal);
  const short = series.filter(d => d.sleepHours !== null && d.sleepHours < sleepGoal - 1);
  if (well.length < 3 || short.length < 2) return null;
  const mean = (xs: HealthDay[]) => xs.reduce((a, d) => a + d.wins, 0) / Math.max(1, xs.length);
  const a = mean(well), b = mean(short);
  if (Math.abs(a - b) <= 0.4) return null;
  return {
    title: 'Sleep and finished goals',
    body: `You averaged ${a.toFixed(1)} finished goals on ${well.length} days after ${sleepGoal} hours or more of sleep, and ${b.toFixed(1)} on ${short.length} days after less than ${sleepGoal - 1} hours. This is a snapshot, not a prediction.`,
  };
}

export function waterFinding(series: HealthDay[], waterGoal: number): { title: string; body: string } | null {
  const logged = series.filter(d => d.water !== null);
  if (logged.length < 4) return null;
  const count = logged.filter(d => (d.water ?? 0) >= waterGoal).length;
  return { title: 'Water in the last 30 days', body: `You logged ${waterGoal} glasses or more on ${count} of ${logged.length} days with a water entry.` };
}

/* ---------- Time blindness, made kind: estimate vs actual ---------- */
export interface TimeTruthRow {
  title: string;
  estimate: number;
  actual: number;
  ratio: number;
  energy: EnergyLevel;
}

export interface TimeTruthSummary {
  rows: TimeTruthRow[];
  unknownCount: number;
  medianRatio: number | null;
  message: string;
  suggestion: string | null;
}

export function timeTruth(items: SanctuaryItem[], t?: Strings): TimeTruthSummary {
  const rows: TimeTruthRow[] = [];
  let unknownCount = 0;
  for (const it of items) {
    if (it.status !== 'Completed' || it.type !== 'todo') continue;
    if (!it.timeEstimateMin || it.timeEstimateMin < 1) continue;
    if (!it.focusMinutesLogged || it.focusMinutesLogged < 1) { unknownCount += 1; continue; }
    rows.push({
      title: it.title,
      estimate: it.timeEstimateMin,
      actual: it.focusMinutesLogged,
      ratio: it.focusMinutesLogged / it.timeEstimateMin,
      energy: it.energy,
    });
  }
  rows.sort((a, b) => b.ratio - a.ratio);
  const ratios = rows.map(r => r.ratio).sort((a, b) => a - b);
  const medianRatio = ratios.length ? ratios[Math.floor(ratios.length / 2)] : null;

  let message: string;
  if (medianRatio === null) {
    message = t ? t.tlEmpty : 'Finish a few goals with the focus timer running, and this will show how your time estimates compare with reality.';
  } else if (medianRatio >= 2.5) {
    message = t ? t.tlMsg25(String(Math.round(medianRatio))) : `Your goals usually take about ${Math.round(medianRatio)}× longer than the guess. That is an ADHD classic, not a flaw.`;
  } else if (medianRatio >= 1.5) {
    message = t ? t.tlMsg15(String(Math.round(medianRatio * 10) / 10)) : `Goals take around ${Math.round(medianRatio * 10) / 10}× your estimate on average. Knowing this is already an edge.`;
  } else if (medianRatio >= 0.8) {
    message = t ? t.tlMsgOk : 'Your estimates are close to reality. Your inner clock is well calibrated.';
  } else {
    message = t ? t.tlMsgFast : 'You finish faster than you estimate. You can trust your speed a little more.';
  }

  let suggestion: string | null = null;
  if (medianRatio !== null && rows.length >= 3) {
    const avgEstimate = Math.round(rows.reduce((s, r) => s + r.estimate, 0) / rows.length);
    suggestion = medianRatio > 1.2
      ? (t ? t.tlSug(avgEstimate, Math.round(avgEstimate * medianRatio)) : `Next time a goal feels like a ${avgEstimate} min job, book ${Math.round(avgEstimate * medianRatio)} min instead.`)
      : (t ? t.tlSugOk : 'Keep booking tasks the same way. Your estimates are working.');
  }
  return { rows: rows.slice(0, 6), unknownCount, medianRatio: medianRatio === null ? null : Math.round(medianRatio * 10) / 10, message, suggestion };
}
