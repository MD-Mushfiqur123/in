export type Lang = 'en' | 'ru';

const EN = {
  dashboard: 'Dashboard',
  today: 'Today',
  focus: 'Focus',
  forest: 'Forest',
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
  routinesSub: 'One tap adds a whole ritual \u2014 anchors and goals together.',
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

const RU: typeof EN = {
  dashboard: 'Главная',
  today: 'Сегодня',
  focus: 'Фокус',
  forest: 'Лес',
  schedule: 'Расписание',
  calendar: 'Календарь',
  health: 'Здоровье',
  analytics: 'Аналитика',
  pip: 'Пип и награды',
  guide: 'Гид',
  goalsLeftToday: (n: number) => {
    const mod10 = n % 10, mod100 = n % 100;
    const word = mod10 === 1 && mod100 !== 11 ? 'задача' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'задачи' : 'задач';
    return `${n} ${word} осталось сегодня`;
  },
  dayOfJourney: (n: number) => `День ${n} вашего пути`,
  addSomething: 'Добавить что-нибудь',
  startFocus: 'Начать фокус-сессию',
  justTwoMinutes: 'Всего 2 минуты',
  focusStudio: 'Фокус-студия',
  oneThingOneRing: 'Одно дело, один круг',
  sessionsToday: (n: number) => {
    const mod10 = n % 10, mod100 = n % 100;
    const word = mod10 === 1 && mod100 !== 11 ? 'сессия' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'сессии' : 'сессий';
    return `${n} ${word} сегодня`;
  },
  focusedToday: 'фокус сегодня',
  thisWeek: 'на этой неделе',
  focusStreak: 'фокус-серия',
  switchesToday: 'переключений сегодня',
  routines: 'Шаблоны рутины',
  routinesSub: 'Один тап добавляет целый ритуал — якоря и цели вместе.',
  addRitual: 'Добавить ритуал',
  added: 'Добавлено',
  energyCurve: 'Кривая энергии',
  energyCurveSub: 'Когда ваш фокус происходит на самом деле',
  bestWindow: (w: string) => `Ваше лучшее время — ${w}`,
  bestDay: 'Лучший день',
  weekStory: 'История этой недели',
  customRewards: 'Свои награды',
  newReward: 'Новая награда',
};

const DICTS: Record<Lang, typeof EN> = { en: EN, ru: RU };

export type Strings = typeof EN;

export const strings = (lang: Lang): Strings => DICTS[lang] ?? EN;

export const LANG_ORDER: readonly Lang[] = ['en', 'ru'] as const;

export const LANG_LABEL: Record<Lang, string> = { en: 'English', ru: 'Русский' };
