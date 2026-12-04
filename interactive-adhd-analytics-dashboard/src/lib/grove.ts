import { ActivityEvent, startOfDay } from '../data/adhdData';

export const TREE_MINUTES = 30;

export interface GroveTier { min: number; name: string; blurb: string }

export const GROVE_TIERS: GroveTier[] = [
  { min: 0, name: 'Seed Pod', blurb: 'Every forest starts as one waiting seed.' },
  { min: 1, name: 'First Sprout', blurb: 'Your first tree is in the ground.' },
  { min: 10, name: 'Sprout Grove', blurb: 'A little cluster is taking shape.' },
  { min: 25, name: 'Sapling Park', blurb: 'Birds are starting to visit.' },
  { min: 50, name: 'Woodland', blurb: 'Shade you can actually sit in.' },
  { min: 100, name: 'Great Forest', blurb: 'This started as 30 quiet minutes.' },
  { min: 200, name: 'Ancient Grove', blurb: 'Legendary. Genuinely legendary.' },
];

export const groveTier = (trees: number): GroveTier => {
  let t = GROVE_TIERS[0];
  for (const tier of GROVE_TIERS) if (trees >= tier.min) t = tier;
  return t;
};

export const nextGroveTier = (trees: number): GroveTier | null =>
  GROVE_TIERS.find(tier => tier.min > trees) ?? null;

export const SPECIES_MILESTONES = [
  { need: 1, name: 'Sprout', emoji: '🌱' },
  { need: 5, name: 'Young Oak', emoji: '🌳' },
  { need: 10, name: 'Mighty Cedar', emoji: '🌲' },
  { need: 25, name: 'Cherry Bloom', emoji: '🌸' },
  { need: 50, name: 'Celestial Willow', emoji: '✨' },
  { need: 100, name: 'Amber Maple', emoji: '🍁' },
] as const;

export const crossedMilestones = (before: number, after: number): Array<{ need: number; name: string; emoji: string }> =>
  SPECIES_MILESTONES.filter(m => m.need > before && m.need <= after);

export const crossedGroveTiers = (before: number, after: number): GroveTier[] =>
  GROVE_TIERS.filter(t => t.min > before && t.min <= after && t.min > 0);

export function treeStats(events: ActivityEvent[], now: number): {
  minutes: number; trees: number; intoTree: number; todayMinutes: number;
} {
  let minutes = 0;
  let todayMinutes = 0;
  const today = startOfDay(now);
  for (const e of events) {
    if (e.type !== 'focus' && e.type !== 'bodydouble') continue;
    const v = e.value ?? 0;
    minutes += v;
    if (e.at >= today) todayMinutes += v;
  }
  return { minutes, trees: Math.floor(minutes / TREE_MINUTES), intoTree: minutes % TREE_MINUTES, todayMinutes };
}

export interface AlbumDay { day: number; label: string; minutes: number; trees: number }

/** Which calendar days planted trees, walking focus events in time order. */
export function treeAlbum(events: ActivityEvent[], now: number, maxDays = 12): AlbumDay[] {
  const focus = events.filter(e => e.type === 'focus' || e.type === 'bodydouble').sort((a, b) => a.at - b.at);
  const perDay = new Map<number, number>();
  let running = 0;
  for (const e of focus) {
    const v = e.value ?? 0;
    const before = Math.floor(running / TREE_MINUTES);
    running += v;
    const after = Math.floor(running / TREE_MINUTES);
    if (after > before) perDay.set(startOfDay(e.at), (perDay.get(startOfDay(e.at)) ?? 0) + (after - before));
  }
  const today = startOfDay(now);
  const days: AlbumDay[] = [];
  const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  for (let i = 0; i < 60 && days.length < maxDays; i++) {
    const d = today - i * 86400000;
    const minutes = focus.filter(e => startOfDay(e.at) === d).reduce((s, e) => s + (e.value ?? 0), 0);
    const trees = perDay.get(d) ?? 0;
    if (trees > 0 || minutes > 0) days.push({ day: d, label: fmt.format(d), minutes, trees });
  }
  return days;
}

export type TreeStage = 'sprout' | 'young' | 'mighty';

export const treeStage = (index: number): TreeStage => {
  const i = Math.max(0, index);
  if (i % 10 === 9) return 'mighty';
  if (i % 3 === 2) return 'young';
  return 'sprout';
};
