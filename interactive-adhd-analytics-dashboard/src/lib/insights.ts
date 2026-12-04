import { DAY, startOfDay, type ActivityEvent, type HealthLog, healthValues } from '../data/adhdData';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Focus + body-double minutes bucketed by hour of day (8am to 10pm). */
export interface EnergySlot { hour: number; mins: number; wins: number }

export function energyCurve(events: ActivityEvent[]): EnergySlot[] {
  const slots: EnergySlot[] = [];
  for (let h = 8; h <= 22; h++) slots.push({ hour: h, mins: 0, wins: 0 });
  for (const e of events) {
    const h = new Date(e.at).getHours();
    if (h < 8 || h > 22) continue;
    const s = slots[h - 8];
    if (e.type === 'focus' || e.type === 'bodydouble') s.mins += e.value ?? 0;
    else if (e.type === 'completed') s.wins += 1;
  }
  return slots;
}

/** The hour window with the most focused minutes. */
export function peakWindow(slots: EnergySlot[]): { label: string; hour: number; mins: number } | null {
  let best: EnergySlot | null = null;
  let bestSum = -1;
  for (let i = 0; i < slots.length; i++) {
    const sum = slots[i].mins + (slots[i + 1]?.mins ?? 0) + (slots[i + 2]?.mins ?? 0);
    if (sum > bestSum) { bestSum = sum; best = slots[i]; }
  }
  if (!best || bestSum <= 0) return null;
  return { label: `${fmtHour12(best.hour)}–${fmtHour12(best.hour + 3)}`, hour: best.hour, mins: bestSum };
}

const fmtHour12 = (h: number): string => (h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`);

/** Average wins per weekday, for the "best day" finding. */
export function weekdayWins(events: ActivityEvent[], now: number, weeks = 6): Array<{ day: number; name: string; avg: number; total: number }> {
  const since = startOfDay(now) - (weeks * 7 - 1) * DAY;
  const wins = events.filter(e => e.type === 'completed' && e.at >= since);
  const byDay = new Map<number, number>();
  for (const e of wins) {
    const d = startOfDay(e.at);
    byDay.set(d, (byDay.get(d) ?? 0) + 1);
  }
  const totals = Array.from({ length: 7 }, () => ({ total: 0, count: 0 }));
  for (const [d, n] of byDay) {
    const wd = new Date(d).getDay();
    totals[wd].total += n;
    totals[wd].count += 1;
  }
  return totals.map((t, i) => ({
    day: i,
    name: DAY_NAMES[i],
    total: t.total,
    avg: t.count > 0 ? Math.round((t.total / t.count) * 10) / 10 : 0,
  }));
}

export interface HabitFinding { key: string; label: string; onAvg: number; offAvg: number; days: number }

/**
 * Correlates next-day wins with a health reading (sleep >= 7h, water >= 6, move >= 20min).
 * Wins counted for the day AFTER the reading, so the finding reads "when you sleep well, tomorrow wins".
 */
export function habitCorrelations(events: ActivityEvent[], health: HealthLog[]): HabitFinding[] {
  const winsByDay = new Map<number, number>();
  for (const e of events) {
    if (e.type !== 'completed') continue;
    const d = startOfDay(e.at);
    winsByDay.set(d, (winsByDay.get(d) ?? 0) + 1);
  }
  const defs = [
    { key: 'sleep', label: 'Sleeping 7h+', test: (v: { sleepHours: number | null }) => (v.sleepHours ?? 0) >= 7 },
    { key: 'water', label: 'Drinking 6+ glasses', test: (v: { water: number | null }) => (v.water ?? 0) >= 6 },
    { key: 'move', label: 'Moving 20+ minutes', test: (v: { moveMin: number | null }) => (v.moveMin ?? 0) >= 20 },
  ];
  return defs.map(def => {
    const buckets = { on: [] as number[], off: [] as number[] };
    for (const log of health) {
      const v = healthValues(log);
      const nextDay = log.day + DAY;
      if (!winsByDay.has(nextDay)) continue;
      buckets[def.test(v) ? 'on' : 'off'].push(winsByDay.get(nextDay) ?? 0);
    }
    const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
    return {
      key: def.key,
      label: def.label,
      onAvg: avg(buckets.on),
      offAvg: avg(buckets.off),
      days: buckets.on.length + buckets.off.length,
    };
  }).filter(f => f.days >= 3);
}

/** Days in a row with at least 30 focused minutes (today counts if already there). */
export function focusStreak(events: ActivityEvent[], now: number): number {
  const byDay = new Map<number, number>();
  for (const e of events) {
    if (e.type !== 'focus' && e.type !== 'bodydouble') continue;
    const d = startOfDay(e.at);
    byDay.set(d, (byDay.get(d) ?? 0) + (e.value ?? 0));
  }
  let streak = 0;
  let day = startOfDay(now);
  if ((byDay.get(day) ?? 0) < 30) day -= DAY;
  while ((byDay.get(day) ?? 0) >= 30) {
    streak += 1;
    day -= DAY;
  }
  return streak;
}

/** How many times today the focus spotlight moved to a different goal. */
export function switchCount(events: ActivityEvent[], now: number): number {
  const today = startOfDay(now);
  const seq = events
    .filter(e => (e.type === 'focus' || e.type === 'bodydouble') && e.itemId && e.at >= today)
    .sort((a, b) => a.at - b.at);
  let switches = 0;
  let last: string | undefined;
  for (const e of seq) {
    if (e.itemId !== last) { switches += 1; last = e.itemId; }
  }
  return switches;
}

/** Win rate on days with body-double sessions vs days without (last 30 days). */
export function bodyDoubleEffect(events: ActivityEvent[], now: number): { onAvg: number; offAvg: number; days: number } {
  const since = startOfDay(now) - 29 * DAY;
  const minsByDay = new Map<number, number>();
  const winsByDay = new Map<number, number>();
  for (const e of events) {
    if (e.at < since) continue;
    const d = startOfDay(e.at);
    if (e.type === 'bodydouble') minsByDay.set(d, (minsByDay.get(d) ?? 0) + (e.value ?? 0));
    else if (e.type === 'completed') winsByDay.set(d, (winsByDay.get(d) ?? 0) + 1);
  }
  const on: number[] = [];
  const off: number[] = [];
  for (let d = since; d <= startOfDay(now); d += DAY) {
    const wins = winsByDay.get(d) ?? 0;
    (minsByDay.get(d) ?? 0) > 0 ? on.push(wins) : off.push(wins);
  }
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
  return { onAvg: avg(on), offAvg: avg(off), days: on.length };
}

export type FocusRangeMode = 'day' | 'week' | 'month' | 'year';

export interface FocusRangeBar { key: string; label: string; min: number }

export function focusRange(events: ActivityEvent[], now: number, mode: FocusRangeMode): {
  totalMin: number; bars: FocusRangeBar[]; best: string | null;
} {
  const focus = events.filter(e => e.type === 'focus' || e.type === 'bodydouble');
  const today = startOfDay(now);
  if (mode === 'day') {
    const mins = new Array<number>(24).fill(0);
    for (const e of focus) if (e.at >= today) mins[new Date(e.at).getHours()] += e.value ?? 0;
    const bars: FocusRangeBar[] = [];
    for (let h = 5; h <= 23; h++) bars.push({ key: `h${h}`, label: fmtHour12(h), min: mins[h] });
    const top = bars.reduce((a, b) => (b.min > a.min ? b : a), bars[0]);
    return { totalMin: mins.reduce((a, b) => a + b, 0), bars, best: top && top.min > 0 ? `${top.label} hour` : null };
  }
  if (mode === 'year') {
    const buckets = new Map<number, number>();
    for (const e of focus) {
      const dt = new Date(e.at);
      buckets.set(dt.getFullYear() * 12 + dt.getMonth(), (buckets.get(dt.getFullYear() * 12 + dt.getMonth()) ?? 0) + (e.value ?? 0));
    }
    const nd = new Date(now);
    const bars: FocusRangeBar[] = [];
    let top: { label: string; min: number } | null = null;
    for (let i = 11; i >= 0; i--) {
      const d = new Date(nd.getFullYear(), nd.getMonth() - i, 1);
      const key = d.getFullYear() * 12 + d.getMonth();
      const min = buckets.get(key) ?? 0;
      bars.push({ key: `m${key}`, label: d.toLocaleDateString([], { month: 'short' }), min });
      const full = d.toLocaleDateString([], { month: 'long', year: 'numeric' });
      if (!top || min > top.min) top = { label: full, min };
    }
    return { totalMin: bars.reduce((a, b) => a + b.min, 0), bars, best: top && top.min > 0 ? top.label : null };
  }
  const days = mode === 'week' ? 7 : 30;
  const since = startOfDay(now) - (days - 1) * DAY;
  const totals = new Map<number, number>();
  for (const e of focus) {
    const d = startOfDay(e.at);
    if (d >= since && d <= today) totals.set(d, (totals.get(d) ?? 0) + (e.value ?? 0));
  }
  const bars: FocusRangeBar[] = [];
  let top: { label: string; min: number } | null = null;
  for (let i = 0; i < days; i++) {
    const d = since + i * DAY;
    const dt = new Date(d);
    const label = mode === 'week' ? dt.toLocaleDateString([], { weekday: 'short' }) : String(dt.getDate());
    const min = totals.get(d) ?? 0;
    bars.push({ key: `d${d}`, label, min });
    const full = mode === 'week' ? label : `${dt.toLocaleDateString([], { month: 'short' })} ${label}`;
    if (!top || min > top.min) top = { label: full, min };
  }
  return {
    totalMin: [...totals.values()].reduce((a, b) => a + b, 0),
    bars,
    best: top && top.min > 0 ? top.label : null,
  };
}

/* ---------- energy × domain matrix ---------- */

export interface MatrixCell { domain: string; energy: string; mins: number }

export function energyDomainMatrix(events: ActivityEvent[], domains: string[], energies: string[]): MatrixCell[] {
  const cells: MatrixCell[] = [];
  const mins = new Map<string, number>();
  for (const e of events) {
    if (e.type !== 'focus' && e.type !== 'bodydouble') continue;
    if (!e.domain || !e.energy) continue;
    const k = `${e.domain}|${e.energy}`;
    mins.set(k, (mins.get(k) ?? 0) + (e.value ?? 0));
  }
  for (const d of domains) for (const en of energies) {
    cells.push({ domain: d, energy: en, mins: mins.get(`${d}|${en}`) ?? 0 });
  }
  return cells;
}

/* ---------- distraction radar ---------- */

export interface DistractionRadar {
  total: number;
  week: number;
  topHour: string | null;
  perDay: number;
}

export function distractionRadar(events: ActivityEvent[], now: number): DistractionRadar {
  const all = events.filter(e => e.type === 'distraction');
  const weekStart = startOfDay(now) - 6 * DAY;
  const week = all.filter(e => e.at >= weekStart).length;
  const hours = new Map<number, number>();
  for (const e of all) {
    const h = new Date(e.at).getHours();
    hours.set(h, (hours.get(h) ?? 0) + 1);
  }
  let top: number | null = null;
  let topN = 0;
  for (const [h, n] of hours) if (n > topN) { topN = n; top = h; }
  const days = new Set(all.map(e => startOfDay(e.at))).size;
  return {
    total: all.length,
    week,
    topHour: top !== null ? fmtHour12(top) : null,
    perDay: days ? Math.round((all.length / days) * 10) / 10 : 0,
  };
}

/* ---------- year wrapped ---------- */

export interface YearWrappedData {
  totalMin: number;
  sessions: number;
  bestMonth: string | null;
  bestMonthMin: number;
  wins: number;
  longestSession: number;
  months: Array<{ label: string; min: number }>;
}

export function yearWrapped(events: ActivityEvent[], now: number): YearWrappedData {
  const focus = events.filter(e => e.type === 'focus' || e.type === 'bodydouble');
  const year = new Date(now).getFullYear();
  const yearStart = new Date(year, 0, 1).getTime();
  const inYear = focus.filter(e => e.at >= yearStart);
  const months = Array.from({ length: 12 }, () => 0);
  for (const e of inYear) months[new Date(e.at).getMonth()] += e.value ?? 0;
  let bestI = 0;
  for (let i = 1; i < 12; i++) if (months[i] > months[bestI]) bestI = i;
  const monthFmt = new Intl.DateTimeFormat(undefined, { month: 'long' });
  return {
    totalMin: inYear.reduce((s, e) => s + (e.value ?? 0), 0),
    sessions: inYear.length,
    bestMonth: months[bestI] > 0 ? monthFmt.format(new Date(year, bestI, 1)) : null,
    bestMonthMin: months[bestI],
    wins: events.filter(e => e.type === 'completed' && e.at >= yearStart).length,
    longestSession: inYear.reduce((m, e) => Math.max(m, e.value ?? 0), 0),
    months: months.map((min, i) => ({ label: monthFmt.format(new Date(year, i, 1)).slice(0, 3), min })),
  };
}
