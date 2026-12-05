import { ActivityEvent, DAY, startOfDay } from '../data/adhdData';
import { startOfWeek } from './analytics';
import wizardImg from '../assets/images/pip-wizard.webp';
import headphonesImg from '../assets/images/pip-headphones.webp';
import partyImg from '../assets/images/pip-party.webp';
import wavingImg from '../assets/images/pip-waving.webp';

export interface ChallengeDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  reward: number;
  hint: string;
  metric: (weekEvents: ActivityEvent[], dailyGoal: number) => number;
}

const countOnDays = (weekEvents: ActivityEvent[], type: ActivityEvent['type'], minPerDay: number, days: number): number => {
  const perDay = new Map<number, number>();
  for (const e of weekEvents) {
    if (e.type !== type) continue;
    const d = startOfDay(e.at);
    perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }
  let n = 0;
  for (const v of perDay.values()) if (v >= minPerDay) n += 1;
  return Math.min(n, days);
};

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'steady-week',
    title: 'Steady Week',
    desc: 'Finish at least your daily goal on 5 different days this week',
    target: 5,
    reward: 120,
    hint: 'Small wins on most days beat one giant day.',
    metric: (weekEvents, dailyGoal) => {
      const winsPerDay = new Map<number, number>();
      for (const e of weekEvents) {
        if (e.type !== 'completed') continue;
        const d = startOfDay(e.at);
        winsPerDay.set(d, (winsPerDay.get(d) ?? 0) + 1);
      }
      let n = 0;
      for (const v of winsPerDay.values()) if (v >= dailyGoal) n += 1;
      return Math.min(n, 5);
    },
  },
  {
    id: 'deep-water',
    title: 'Deep Water Week',
    desc: 'Log 60 minutes of focus timer time this week',
    target: 60,
    reward: 100,
    hint: 'Focus minutes come from the focus timer and body doubles.',
    metric: weekEvents => weekEvents.filter(e => e.type === 'focus' || e.type === 'bodydouble').reduce((sum, e) => sum + (e.value ?? 0), 0),
  },
  {
    id: 'gentle-rhythm',
    title: 'Gentle Rhythm',
    desc: 'Check in with your anchors on 4 different days this week',
    target: 4,
    reward: 80,
    hint: 'Anchors are the tiny one-minute routines.',
    metric: weekEvents => countOnDays(weekEvents, 'habit', 1, 4),
  },
];

export interface QuestStep {
  id: string;
  title: string;
  desc: string;
  target: number;
  metric: (allEvents: ActivityEvent[]) => number;
}
export interface QuestChain {
  id: string;
  title: string;
  desc: string;
  reward: number;
  steps: QuestStep[];
}

const totalOf = (events: ActivityEvent[], type: ActivityEvent['type']): number => events.filter(e => e.type === type).length;

export const QUEST_CHAINS: QuestChain[] = [
  {
    id: 'morning-pilot',
    title: 'Morning Pilot',
    desc: 'Turn tiny routines into a runway you can take off from every day.',
    reward: 250,
    steps: [
      { id: 'mp-1', title: 'First anchor', desc: 'Complete any anchor once', target: 1, metric: ev => totalOf(ev, 'habit') },
      { id: 'mp-2', title: 'Anchor week', desc: 'Log 10 anchor check-ins', target: 10, metric: ev => totalOf(ev, 'habit') },
      { id: 'mp-3', title: 'Co-pilot', desc: 'Log 40 anchor check-ins', target: 40, metric: ev => totalOf(ev, 'habit') },
    ],
  },
  {
    id: 'sky-cartographer',
    title: 'Sky Cartographer',
    desc: 'Map your own energy and attention across a whole season of days.',
    reward: 300,
    steps: [
      { id: 'sc-1', title: 'Mood check', desc: 'Log 3 mood check-ins', target: 3, metric: ev => totalOf(ev, 'mood') },
      { id: 'sc-2', title: 'Health week', desc: 'Log health readings on 7 days', target: 7, metric: ev => countOnDays(ev, 'water', 1, 7) + countOnDays(ev, 'move', 1, 7) },
      { id: 'sc-3', title: 'Reflect', desc: 'Save a Weekly Review', target: 1, metric: ev => totalOf(ev, 'review') },
    ],
  },
  {
    id: 'storm-weatherer',
    title: 'Storm Weatherer',
    desc: 'Build the tools you reach for when everything is too much.',
    reward: 350,
    steps: [
      { id: 'sw-1', title: 'Shrink it', desc: 'Shrink an overwhelming goal once', target: 1, metric: ev => totalOf(ev, 'shrink') },
      { id: 'sw-2', title: 'Breathe', desc: 'Finish a calm breathing reset', target: 1, metric: ev => totalOf(ev, 'breathe') },
      { id: 'sw-3', title: 'Rest is a skill', desc: 'Take 3 rest days or freezes', target: 3, metric: ev => totalOf(ev, 'rest') + totalOf(ev, 'freeze') },
    ],
  },
];

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  img: string;
  /** Only buyable once this quest chain is complete */
  needQuest?: string;
}

export interface PassTier { min: number; reward: number; label: string }

/** Grove Pass: a monthly focus-minute ladder. Every month starts fresh. */
export const GROVE_PASS: PassTier[] = [
  { min: 120, reward: 100, label: 'Campfire' },
  { min: 300, reward: 150, label: 'Canopy' },
  { min: 600, reward: 220, label: 'Ridgeline' },
  { min: 1200, reward: 350, label: 'Summit' },
];

export const passKey = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const DEFAULT_PIP_IMG = wavingImg;

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'pip-wizard', name: 'Sky Wizard', desc: 'A star-spun hat for days that need a little magic.', price: 400, img: wizardImg },
  { id: 'pip-headphones', name: 'Lofi Co-Pilot', desc: 'Headphones on, world off. For long calm focus runs.', price: 550, img: headphonesImg },
  { id: 'pip-party', name: 'Win Party', desc: 'Confetti-ready Pip for celebrating the small wins.', price: 300, img: partyImg },
  { id: 'pip-deep', name: 'Deep Diver', desc: 'Earned only by finishing the Storm Weatherer quest chain.', price: 700, img: wizardImg, needQuest: 'storm-weatherer' },
];

export const weekKey = (now: number): string => String(startOfWeek(now));
export const weekEventsOf = (events: ActivityEvent[], now: number): ActivityEvent[] => {
  const from = startOfWeek(now);
  const to = from + 7 * DAY;
  return events.filter(e => e.at >= from && e.at < to);
};
export const isSameWeek = (a: number, b: number): boolean => startOfWeek(a) === startOfWeek(b);
