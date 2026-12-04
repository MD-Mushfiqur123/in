export type Lang = 'en' | 'bn';

const EN = {
  dashboard: 'Dashboard',
  today: 'Today',
  focus: 'Focus',
  schedule: 'Schedule',
  calendar: 'Calendar',
  health: 'Health',
  analytics: 'Analytics',
  pip: 'Pip & Badges',
  guide: 'Guide',
  goalsLeftToday: (n: number) => `${n} goal${n === 1 ? '' : 's'} left today`,
  dayOfJourney: (n: number) => `Day ${n} of your journey`,
  addSomething: 'Add something',
  startFocus: 'Start focus session',
  justTwoMinutes: 'Just 2 minutes',
  focusStudio: 'Focus studio',
  oneThingOneRing: 'One thing, one ring',
  sessionsToday: (n: number) => `session${n === 1 ? '' : 's'} today`,
  focusedToday: 'focused today',
  thisWeek: 'this week',
  focusStreak: 'focus streak',
  switchesToday: 'switches today',
  routines: 'Routine templates',
  routinesSub: 'One tap adds a whole ritual — anchors and goals together.',
  addRitual: 'Add ritual',
  added: 'Added',
  energyCurve: 'Energy curve',
  energyCurveSub: 'When your focus actually happens',
  bestWindow: (w: string) => `Your best window is ${w}`,
  bestDay: 'Best day',
  weekStory: 'This week\u2019s story',
  customRewards: 'Custom rewards',
  newReward: 'New reward',
};

const BN: typeof EN = {
  dashboard: 'ড্যাশবোর্ড',
  today: 'আজ',
  focus: 'ফোকাস',
  schedule: 'সময়সূচি',
  calendar: 'ক্যালেন্ডার',
  health: 'স্বাস্থ্য',
  analytics: 'অ্যানালিটিক্স',
  pip: 'পিপ ও ব্যাজ',
  guide: 'গাইড',
  goalsLeftToday: (n: number) => `আজ আর ${n}টা কাজ বাকি`,
  dayOfJourney: (n: number) => `আপনার যাত্রার ${n} তম দিন`,
  addSomething: 'কিছু যোগ করুন',
  startFocus: 'ফোকাস শুরু করুন',
  justTwoMinutes: 'মাত্র ২ মিনিট',
  focusStudio: 'ফোকাস স্টুডিও',
  oneThingOneRing: 'একটা কাজ, একটা রিং',
  sessionsToday: (n: number) => `আজ ${n}টা সেশন`,
  focusedToday: 'আজ ফোকাস',
  thisWeek: 'এই সপ্তাহে',
  focusStreak: 'ফোকাস স্ট্রিক',
  switchesToday: 'আজ সুইচ',
  routines: 'রুটিন টেমপ্লেট',
  routinesSub: 'এক ট্যাপে পুরো রিচুয়াল — অ্যাংকর আর কাজ একসাথে।',
  addRitual: 'রিচুয়াল যোগ করুন',
  added: 'যোগ হয়েছে',
  energyCurve: 'এনার্জি কার্ভ',
  energyCurveSub: 'আপনার ফোকাস আসলে কখন ঘটে',
  bestWindow: (w: string) => `আপনার সেরা সময় ${w}`,
  bestDay: 'সেরা দিন',
  weekStory: 'এই সপ্তাহের গল্প',
  customRewards: 'নিজের রিওয়ার্ড',
  newReward: 'নতুন রিওয়ার্ড',
};

const DICTS: Record<Lang, typeof EN> = { en: EN, bn: BN };

export type Strings = typeof EN;

export const strings = (lang: Lang): Strings => DICTS[lang] ?? EN;

export const LANG_LABEL: Record<Lang, string> = { en: 'English', bn: 'বাংলা' };
