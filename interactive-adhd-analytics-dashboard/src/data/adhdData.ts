// flow. — types, constants and pure helpers for the local-first data model.
// No fake sample records live here: every item is created by the person using the app.

export type DateRange = 'today' | '7d' | '30d' | '90d';
export type DomainSegment = 'Work' | 'Creative' | 'Life Admin' | 'Quick Capture';
export type EnergyLevel = 'High Focus' | 'Medium Flow' | 'Low Spoon';
export type ItemType = 'todo' | 'note';
export type ItemStatus = 'Queued' | 'Completed' | 'Brain Dump' | 'Filed';
export type Plan = 'today' | 'tomorrow' | 'someday';
export type RepeatFreq = 'none' | 'daily' | 'weekdays' | 'weekly';
export type EventType =
  | 'created'
  | 'completed'
  | 'reopened'
  | 'converted'
  | 'focus'
  | 'mood'
  | 'habit'
  | 'filed'
  | 'rest'
  | 'shrink'
  | 'review'
  | 'breathe'
  | 'water'
  | 'sleep'
  | 'move'
  | 'meds'
  | 'nature'
  | 'screens'
  | 'bodydouble'
  | 'dumpsprint'
  | 'transition'
  | 'dopamine'
  | 'shuffle'
  | 'freeze'
  | 'challenge'
  | 'quest'
  | 'shop'
  | 'distraction';

export const DAY = 86400000;
export const HOUR = 3600000;

export const DOMAINS: DomainSegment[] = ['Work', 'Creative', 'Life Admin', 'Quick Capture'];
export const ENERGIES: EnergyLevel[] = ['High Focus', 'Medium Flow', 'Low Spoon'];
export const STATUSES: ItemStatus[] = ['Queued', 'Completed', 'Brain Dump', 'Filed'];
export const REPEATS: RepeatFreq[] = ['none', 'daily', 'weekdays', 'weekly'];
export const REPEAT_LABEL: Record<RepeatFreq, string> = {
  none: 'One-off',
  daily: 'Daily',
  weekdays: 'Weekdays',
  weekly: 'Weekly',
};
export const EVENT_TYPES: EventType[] = [
  'created', 'completed', 'reopened', 'converted', 'focus', 'mood',
  'habit', 'filed', 'rest', 'shrink', 'review', 'breathe',
  'water', 'sleep', 'move', 'meds', 'nature', 'screens',
  'bodydouble', 'dumpsprint', 'transition', 'dopamine', 'shuffle', 'freeze',
  'challenge', 'quest', 'shop', 'distraction',
];
export const ANCHOR_COLORS = ['#FF6B6B', '#5BB8FF', '#FF9A4D', '#8BD17C', '#B79CFF', '#FFC531'];
export const TAG_COLORS = ['#FF6B2C', '#3B82F6', '#2BB673', '#A855F7', '#E9A800', '#EC4899'];

export interface Step { id: string; text: string; done: boolean }

/** A goal (todo) or a thought (note). Stored as-is in the local database. */
export interface SanctuaryItem {
  id: string;
  title: string;
  snippet: string;
  type: ItemType;
  domain: DomainSegment;
  energy: EnergyLevel;
  timeEstimateMin: number;
  focusMinutesLogged: number;
  status: ItemStatus;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
  dueAt: number | null;
  steps: Step[];
  repeat?: RepeatFreq;
  tags?: string[];
  scheduledHour?: number | null;
  reminderAt?: number | null;
  /** Picked as one of "today's three" (the rule of three). */
  starred?: boolean;
  source?: 'example';
}

/** Item plus values worked out at read time (never stored). */
export type ItemView = SanctuaryItem & {
  daysAgo: number;
  hourOfDay: number;
  createdAtLabel: string;
  stale: boolean;
  late: boolean;
  dueLabel: string | null;
  plan: Plan;
};

/** One thing that happened, with a real timestamp. Charts are built only from these. */
export interface ActivityEvent {
  id: string;
  type: EventType;
  at: number;
  itemId?: string;
  ref?: string;
  value?: number;
  domain?: DomainSegment;
  energy?: EnergyLevel;
  itemType?: ItemType;
  source?: 'example';
}

export interface Anchor { id: string; title: string; color: string; createdAt: number; source?: 'example'; /** Local time "HH:MM" for a daily nudge, or null */ remindAt?: string | null; /** Days per week the user aims for (1-7), default 7 */ targetPerWeek?: number; archived?: boolean }

/** Saved weekly reflection from the guided Weekly Review ritual. */
export interface WeeklyReview {
  id: string;
  weekStart: number;
  createdAt: number;
  wentWell: string;
  drained: string;
  nextFocus: string;
  winsCount: number;
  focusMinutes: number;
}

export interface Settings {
  id: 'app';
  name: string;
  onboarded: boolean;
  dailyGoal: number;
  theme: 'light' | 'dark' | 'system';
  sound: boolean;
  reduceMotion: boolean;
  /** Play the short animated intro on launch */
  intro: boolean;
  /** Offer a short break after each finished focus session */
  focusBreaks: boolean;
  /** Day (ms at midnight) the welcome-back banner was last dismissed */
  welcomeBackDay: number | null;
  /** Optional personal Mistral API key for Pip AI (stored only on this device) */
  mistralApiKey: string;
  /** Mistral model for Pip AI */
  mistralModel: string;
  /** Interface language */
  lang: 'en' | 'bn';
  /** Soft chime every 25 focused minutes (time blindness helper) */
  focusBells: boolean;
  /** Day (ms at midnight) this account was born — powers the journey counter */
  firstDay: number | null;
  /** Preferred flavour of daily quotes, or 'all' */
  quoteVibe: 'all' | 'grit' | 'calm' | 'spark' | 'truth';
  /** Personal rewards the user defined, bought with XP */
  customRewards: Array<{ id: string; label: string; cost: number }>;
  /** Name of your forest island, shown in Forest and on share cards */
  islandName: string;
  /** Accent colour preset for the whole interface */
  accent: 'sunset' | 'ocean' | 'forest' | 'violet';
  /** Extra-readable typeface for dyslexia-friendly reading */
  readableFont: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app', name: '', onboarded: false, dailyGoal: 3, theme: 'light', sound: true, reduceMotion: false,
  intro: true, focusBreaks: true, welcomeBackDay: null, mistralApiKey: '', mistralModel: 'mistral-small-latest',
  lang: 'en', focusBells: true, firstDay: null, quoteVibe: 'all', customRewards: [],
  islandName: '', accent: 'sunset', readableFont: false,
};

export type HealthEnergy = 1 | 2 | 3 | 4 | 5;

// A blank field is not a zero reading. Keep it out of the planner and trends.
export interface HealthValues {
  water: number | null;
  sleepHours: number | null;
  moveMin: number | null;
  outsideMin: number | null;
  medsTaken: boolean | null;
  energy: HealthEnergy | null;
  lateScreensMin: number | null;
}

export interface HealthLog extends HealthValues {
  id: string;
  /** Local day this log belongs to (milliseconds at 00:00) */
  day: number;
  updatedAt: number;
}

export const HEALTH_LIMITS = { water: 20, sleepHours: 16, moveMin: 900, outsideMin: 900, lateScreensMin: 900 };

export const healthValues = (entry: HealthLog | null): HealthValues => ({
  water: entry?.water ?? null,
  sleepHours: entry?.sleepHours ?? null,
  moveMin: entry?.moveMin ?? null,
  outsideMin: entry?.outsideMin ?? null,
  medsTaken: entry?.medsTaken ?? null,
  energy: entry?.energy ?? null,
  lateScreensMin: entry?.lateScreensMin ?? null,
});

export function sameHealthValues(a: HealthValues, b: HealthValues): boolean {
  return (Object.keys(a) as (keyof HealthValues)[]).every(key => a[key] === b[key]);
}

export const HEALTH_DEFAULTS = {
  waterGoal: 8,
  sleepGoalHours: 8,
  moveGoalMin: 20,
  outsideGoalMin: 15,
};

/** A square on the calendar grid. */
export interface CalendarCell {
  day: number;
  inMonth: boolean;
  isToday: boolean;
  wins: number;
  focusMin: number;
  rest: boolean;
  water: number | null;
  sleepHours: number | null;
  moveMin: number | null;
  energy: number | null;
  scheduled: number;
  hasHealth: boolean;
}

/** One point of the momentum line chart. Produced by the analytics layer from real events. */
export interface TimeSeriesPoint {
  label: string;
  subLabel: string;
  tasksCompleted: number;
  notesCaptured: number;
  focusHours: number;
  flowScore: number;
  dominantDomain: DomainSegment;
  peakEnergy: EnergyLevel;
}

/** One bar of the hour-by-hour chart. */
export interface HourlySlotMetric {
  hour: number;
  label: string;
  windowTitle: string;
  adhdStateNote: string;
  completedCount: number;
  notesCount: number;
  avgFocusMinutes: number;
  dominantEnergy: EnergyLevel;
}

export const startOfDay = (ts: number): number => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const endOfDay = (ts: number): number => startOfDay(ts) + DAY - 1;

export function planToDue(plan: Plan, now: number): number | null {
  if (plan === 'today') return endOfDay(now);
  if (plan === 'tomorrow') return endOfDay(now + DAY);
  return null;
}

export function planOf(dueAt: number | null, now: number): Plan {
  if (dueAt === null) return 'someday';
  return dueAt <= endOfDay(now) ? 'today' : 'tomorrow';
}

/** Next occurrence timestamp for a repeating goal after completion. */
export function nextRepeatDue(repeat: RepeatFreq, fromNow: number): number | null {
  if (repeat === 'none') return null;
  const base = new Date(startOfDay(fromNow));
  if (repeat === 'daily') {
    base.setDate(base.getDate() + 1);
    return endOfDay(base.getTime());
  }
  if (repeat === 'weekdays') {
    base.setDate(base.getDate() + 1);
    while (base.getDay() === 0 || base.getDay() === 6) base.setDate(base.getDate() + 1);
    return endOfDay(base.getTime());
  }
  base.setDate(base.getDate() + 7);
  return endOfDay(base.getTime());
}

/** Extracts inline #tags from a capture string and returns clean title + unique tags. */
export function extractTags(raw: string): { title: string; tags: string[] } {
  const found: string[] = [];
  const clean = raw
    .replace(/(^|\s)#([a-zA-Z0-9_-]{1,24})/g, (_match, lead: string, tag: string) => {
      const low = tag.toLowerCase();
      if (!found.includes(low) && found.length < 6) found.push(low);
      return lead;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { title: clean || raw.trim(), tags: found };
}

/** Deterministic colour for any tag string. */
export function tagColor(tag: string): string {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_COLORS[h % TAG_COLORS.length];
}

/** Smart 2-minute micro-starters for the ADHD "Shrink It" button. */
export function suggestMicroStarters(title: string, domain: DomainSegment): string[] {
  const low = title.toLowerCase();
  if (/email|reply|message|call|text|invoice|send/.test(low)) {
    return [
      'Just open the thread / contact — do not type yet',
      'Write a messy 2-line draft (no editing)',
      'Hit send or schedule it for 9 AM',
    ];
  }
  if (/write|draft|blog|post|report|update|brief|slides|doc/.test(low)) {
    return [
      'Open a blank page and type only the title',
      'Bullet 3 ugly keywords — zero grammar allowed',
      'Set a 5-min timer and write 2 sentences',
    ];
  }
  if (/clean|tidy|wash|organise|organize|desk|room|laundry|bill|pay/.test(low)) {
    return [
      'Put on one song and touch only 3 items',
      'Clear one flat corner — stop when the song ends',
      'Open the portal / grab the basket — that counts',
    ];
  }
  if (domain === 'Creative') {
    return [
      'Open the tool and make one rough sketch/line',
      'Spend 5 playful minutes with zero judgement',
      'Save a tiny version 0.1 and stop',
    ];
  }
  return [
    `Open everything needed for “${title.slice(0, 28)}”`,
    'Do just the first 2 minutes — permission to stop after',
    'Write down the very next tiny physical move',
  ];
}

export function ageLabel(ms: number): string {
  if (ms < 60000) return 'just now';
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

export function dueLabel(dueAt: number | null, open: boolean, now: number): string | null {
  if (dueAt === null || !open) return null;
  const diff = Math.round((startOfDay(dueAt) - startOfDay(now)) / DAY);
  if (diff < 0) return diff === -1 ? 'Was due yesterday' : `Was due ${Math.abs(diff)} days ago`;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return `In ${diff} days`;
}

export function deriveItem(item: SanctuaryItem, now: number): ItemView {
  const open = item.status !== 'Completed';
  const ageMs = Math.max(0, now - item.createdAt);
  const stale = open && (item.status === 'Brain Dump' ? ageMs >= 24 * HOUR : now - item.updatedAt >= 72 * HOUR);
  const late = open && item.type === 'todo' && item.dueAt !== null && item.dueAt < startOfDay(now);
  return {
    ...item,
    daysAgo: Math.max(0, Math.round((startOfDay(now) - startOfDay(item.createdAt)) / DAY)),
    hourOfDay: new Date(item.createdAt).getHours(),
    createdAtLabel: ageLabel(ageMs),
    stale,
    late,
    dueLabel: dueLabel(item.dueAt, open, now),
    plan: planOf(item.dueAt, now),
  };
}

export const DOMAIN_META: Record<DomainSegment, { label: string; color: string; darkColor: string; description: string }> = {
  Work: { label: 'Work', color: '#FF5A5F', darkColor: '#FF7A7E', description: 'Deep work, projects and deliverables' },
  Creative: { label: 'Creative', color: '#3B82F6', darkColor: '#6CA6FF', description: 'Writing, design and new ideas' },
  'Life Admin': { label: 'Life Admin', color: '#2BB673', darkColor: '#4ADE80', description: 'Home, health, errands and logistics' },
  'Quick Capture': { label: 'Quick Capture', color: '#E9A800', darkColor: '#FFD166', description: 'Fleeting thoughts caught before they vanished' },
};

export const ENERGY_META: Record<EnergyLevel, { label: string; badgeColor: string; darkBadgeColor: string; caption: string }> = {
  'High Focus': { label: 'High Focus', badgeColor: '#FF6B2C', darkBadgeColor: '#FF8A4C', caption: 'Needs your clearest window' },
  'Medium Flow': { label: 'Medium Flow', badgeColor: '#3B82F6', darkBadgeColor: '#6CA6FF', caption: 'Steady, ordinary effort' },
  'Low Spoon': { label: 'Low Spoon', badgeColor: '#2BB673', darkBadgeColor: '#4ADE80', caption: 'Doable on a low-energy day' },
};

export const DATE_RANGE_MAX_DAYS: Record<DateRange, number> = { today: 0, '7d': 6, '30d': 29, '90d': 90 };
export const DATE_RANGE_LABELS: Record<DateRange, { short: string; full: string }> = {
  today: { short: 'Today', full: 'Today' },
  '7d': { short: '7 days', full: 'Last 7 days' },
  '30d': { short: '30 days', full: 'Last 30 days' },
  '90d': { short: '90 days', full: 'Last 90 days' },
};
