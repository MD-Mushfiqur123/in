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

export type TreeStage = 'sprout' | 'young' | 'mighty';

export const treeStage = (index: number): TreeStage => {
  const i = Math.max(0, index);
  if (i % 10 === 9) return 'mighty';
  if (i % 3 === 2) return 'young';
  return 'sprout';
};
