// flow. daily planner — a small, explainable scheduling algorithm.
//
// It only uses what the person has actually done (completed events, focus sessions,
// today's health check-in) and the task's own properties. It never invents data, and
// every suggestion comes with a plain-language reason.

import { DAY, HOUR, DomainSegment, EnergyLevel, ItemView, startOfDay } from '../data/adhdData';

export interface EnergyCurvePoint { hour: number; label: string; level: 1 | 2 | 3; source: 'you' | 'default' }

export interface PlannerTask {
  item: ItemView;
  /** 0..100 — higher means "do this sooner" */
  priority: number;
  /** estimated minutes with a personal padding factor applied */
  paddedMin: number;
  reasons: string[];
  suggestedHour: number | null;
}

export interface PlannerResult {
  tasks: PlannerTask[];
  /** total padded minutes of everything that was placed */
  plannedMin: number;
  capacityMin: number;
  fits: boolean;
  curve: EnergyCurvePoint[];
  /** true when the curve is built from real history */
  curveIsPersonal: boolean;
  load: 'light' | 'steady' | 'heavy';
  overflow: ItemView[];
}

const WINDOW_START = 8;
const WINDOW_END = 22;
const ENERGY_TO_LEVEL: Record<EnergyLevel, 1 | 2 | 3> = { 'Low Spoon': 1, 'Medium Flow': 2, 'High Focus': 3 };

/** A gentle circadian default. Only used until there is enough personal history. */
const DEFAULT_CURVE: EnergyCurvePoint[] = [
  { hour: 8, label: '8 AM', level: 2, source: 'default' },
  { hour: 9, label: '9 AM', level: 3, source: 'default' },
  { hour: 10, label: '10 AM', level: 3, source: 'default' },
  { hour: 11, label: '11 AM', level: 2, source: 'default' },
  { hour: 12, label: '12 PM', level: 1, source: 'default' },
  { hour: 13, label: '1 PM', level: 1, source: 'default' },
  { hour: 14, label: '2 PM', level: 1, source: 'default' },
  { hour: 15, label: '3 PM', level: 2, source: 'default' },
  { hour: 16, label: '4 PM', level: 2, source: 'default' },
  { hour: 17, label: '5 PM', level: 2, source: 'default' },
  { hour: 18, label: '6 PM', level: 1, source: 'default' },
  { hour: 19, label: '7 PM', level: 1, source: 'default' },
  { hour: 20, label: '8 PM', level: 2, source: 'default' },
  { hour: 21, label: '9 PM', level: 2, source: 'default' },
];

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/**
 * Personal energy curve from real wins. Each hour's score is the share of that hour's
 * completions relative to the person's busiest hour, turned into a 1-3 level.
 */
export function buildEnergyCurve(
  completedHours: number[],
  nowHour: number,
  todayEnergy: number | null,
): { curve: EnergyCurvePoint[]; personal: boolean } {
  const base = DEFAULT_CURVE.map(p => ({ ...p }));
  const enough = completedHours.length >= 6;

  if (enough) {
    const counts = new Array(24).fill(0);
    for (const h of completedHours) counts[h] = (counts[h] ?? 0) + 1;
    const max = Math.max(...counts, 1);
    for (const p of base) {
      const share = (counts[p.hour] ?? 0) / max;
      p.level = share >= 0.66 ? 3 : share >= 0.3 ? 2 : 1;
      p.source = 'you';
    }
  }

  // A low-energy day softens the whole curve; a strong one lifts it a little.
  if (todayEnergy !== null) {
    const shift = todayEnergy <= 2 ? -1 : todayEnergy >= 4 ? 0 : 0;
    for (const p of base) p.level = clamp(p.level + shift, 1, 3) as 1 | 2 | 3;
    if (todayEnergy >= 4) {
      for (const p of base) if (p.level === 2 && p.hour >= 9 && p.hour <= 11) p.level = 3;
    }
    void nowHour;
  }
  return { curve: base, personal: enough };
}

/**
 * How much longer things really take than estimated, learned from completed goals
 * that have a logged focus session. Falls back to 1.5× (a common ADHD-safe padding).
 */
export function paddingFactor(views: ItemView[]): { factor: number; learned: boolean; samples: number } {
  const measured = views.filter(v => v.type === 'todo' && v.status === 'Completed' && v.focusMinutesLogged > 0 && v.timeEstimateMin > 0);
  if (measured.length < 3) return { factor: 1.5, learned: false, samples: measured.length };
  const ratio = measured.reduce((a, v) => a + v.focusMinutesLogged, 0) / measured.reduce((a, v) => a + v.timeEstimateMin, 0);
  return { factor: clamp(ratio, 1, 3), learned: true, samples: measured.length };
}

/** Domain weight for the "sameday" balancing pass. */
const DOMAIN_WEIGHT: Record<DomainSegment, number> = { Work: 1.2, Creative: 1, 'Life Admin': 0.8, 'Quick Capture': 0.6 };

export function planDay(
  open: ItemView[],
  opts: {
    completedHours: number[];
    todayEnergy: number | null;
    /** minutes already spoken for today (completed work + logged focus) */
    spentMin: number;
    allViews: ItemView[];
    restDay: boolean;
  },
): PlannerResult {
  const { curve, personal } = buildEnergyCurve(opts.completedHours, new Date().getHours(), opts.todayEnergy);
  const pad = paddingFactor(opts.allViews);

  // Capacity shrinks on low-energy days and on rest days, and by what's already done.
  const baseCapacity = 5 * 60;
  const energyScale = opts.todayEnergy === null ? 1 : opts.todayEnergy <= 2 ? 0.55 : opts.todayEnergy <= 3 ? 0.8 : 1;
  const capacityMin = opts.restDay ? 0 : Math.max(45, Math.round(baseCapacity * energyScale - opts.spentMin));

  const tasks: PlannerTask[] = open.map(item => {
    const reasons: string[] = [];
    let priority = 40;

    if (item.late) { priority += 34; reasons.push('past its day'); }
    else if (item.plan === 'today') { priority += 28; reasons.push('planned for today'); }
    else if (item.plan === 'tomorrow') { priority += 14; reasons.push('due tomorrow'); }

    if (item.stale) { priority += 10; reasons.push('untouched for a while'); }
    if (item.repeat && item.repeat !== 'none') { priority += 8; reasons.push('keeps a routine going'); }

    const want = ENERGY_TO_LEVEL[item.energy];
    if (opts.todayEnergy !== null && opts.todayEnergy <= 2 && want === 1) { priority += 14; reasons.push('easy on a low day'); }
    if (opts.todayEnergy !== null && opts.todayEnergy >= 4 && want === 3) { priority += 14; reasons.push('uses your strong window'); }

    // Small things first: they build momentum and are cheaper to context-switch into.
    if (item.timeEstimateMin <= 10) { priority += 10; reasons.push('a quick win'); }

    priority += (DOMAIN_WEIGHT[item.domain] - 0.6) * 6;
    priority = clamp(Math.round(priority), 0, 100);

    return { item, priority, paddedMin: Math.round(item.timeEstimateMin * pad.factor), reasons, suggestedHour: item.scheduledHour ?? null };
  });

  tasks.sort((a, b) => b.priority - a.priority);

  // Keep only what realistically fits. The rest is set aside honestly, not hidden.
  const kept: PlannerTask[] = [];
  const overflow: ItemView[] = [];
  let plannedMin = 0;
  for (const t of tasks) {
    if (plannedMin + t.paddedMin <= capacityMin || (kept.length === 0 && !opts.restDay && capacityMin > 0)) {
      kept.push(t);
      plannedMin += t.paddedMin;
    } else {
      overflow.push(t.item);
    }
  }

  // Place unslotted tasks into the best-fitting hours: hard tasks in high-energy hours,
  // easy tasks in dips. Already-scheduled tasks keep the hour the person chose.
  const usedHours = new Map<number, number>();
  for (const t of kept) if (t.suggestedHour !== null) usedHours.set(t.suggestedHour, (usedHours.get(t.suggestedHour) ?? 0) + t.paddedMin);

  const hardFirst = [...kept].sort((a, b) => ENERGY_TO_LEVEL[b.item.energy] - ENERGY_TO_LEVEL[a.item.energy] || b.priority - a.priority);
  const nowHour = new Date().getHours();
  for (const t of hardFirst) {
    if (t.suggestedHour !== null) continue;
    const want = ENERGY_TO_LEVEL[t.item.energy];
    let best: number | null = null;
    let bestScore = -Infinity;
    for (const p of curve) {
      if (p.hour < WINDOW_START || p.hour > WINDOW_END - 1) continue;
      if (p.hour <= nowHour && !opts.restDay) continue;
      const load = usedHours.get(p.hour) ?? 0;
      if (load >= 50) continue;
      let score = 0;
      if (want === 3) score = p.level * 10;
      else if (want === 1) score = (4 - p.level) * 6 + 6; // easy tasks fill the dips
      else score = p.level * 6;
      score -= load / 10;
      if (p.hour >= 20 && want === 3) score -= 8; // don't push hard work late
      if (score > bestScore) { bestScore = score; best = p.hour; }
    }
    if (best === null) {
      // Everything is full: keep the task but mark the plan as tight.
      continue;
    }
    t.suggestedHour = best;
    usedHours.set(best, (usedHours.get(best) ?? 0) + t.paddedMin);
    const point = curve.find(c => c.hour === best);
    if (point) {
      t.reasons.push(
        want === 3
          ? `${point.label} is a strong hour${personal ? ' for you' : ''}`
          : want === 1
            ? `${point.label} is a gentle dip, good for easy things`
            : `${point.label} suits steady work`,
      );
    }
  }

  const keptIds = new Set(kept.map(t => t.item.id));
  for (const t of tasks) if (!keptIds.has(t.item.id)) overflow.push(t.item);

  kept.sort((a, b) => (a.suggestedHour ?? 99) - (b.suggestedHour ?? 99) || b.priority - a.priority);

  const ratio = capacityMin > 0 ? plannedMin / capacityMin : 0;
  const load: PlannerResult['load'] = opts.restDay || ratio === 0 ? 'light' : ratio <= 0.6 ? 'steady' : 'heavy';

  return {
    tasks: kept,
    plannedMin,
    capacityMin,
    fits: overflow.length === 0,
    curve,
    curveIsPersonal: personal,
    load,
    overflow: dedupeBy(overflow, keptIds),
  };
}

function dedupeBy(list: ItemView[], exclude: Set<string>): ItemView[] {
  const seen = new Set<string>();
  const out: ItemView[] = [];
  for (const v of list) {
    if (exclude.has(v.id) || seen.has(v.id)) continue;
    seen.add(v.id);
    out.push(v);
  }
  return out;
}

/** Plain-language summary used at the top of the planner. */
export function describePlan(r: PlannerResult, pad: { factor: number; learned: boolean }, restDay: boolean): string {
  if (restDay) return 'Rest day. Nothing is planned, and that is the plan.';
  if (r.tasks.length === 0) return 'Nothing open for today. Add one small goal when you are ready.';
  const mins = r.plannedMin;
  const dur = mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ''}` : `${mins}m`;
  const padNote = pad.learned ? `Timings are padded ×${pad.factor.toFixed(1)} from your own history.` : 'Timings are padded ×1.5, a safe default until there is history.';
  if (r.fits) return `${r.tasks.length} goal${r.tasks.length === 1 ? '' : 's'}, about ${dur} of real time. ${padNote}`;
  return `${r.tasks.length} goal${r.tasks.length === 1 ? '' : 's'} fit today (about ${dur}). ${r.overflow.length} more were set aside so the day stays doable. ${padNote}`;
}

export const hoursBetween = (a: number, b: number): number => Math.max(0, Math.round((b - a) / HOUR));
export const daysBetween = (a: number, b: number): number => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
