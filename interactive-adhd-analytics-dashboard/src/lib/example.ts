// Optional example week. Never loaded unless the person chooses it in onboarding,
// clearly labelled as example data, and removable with one button in Settings.
import { ActivityEvent, Anchor, DAY, DomainSegment, EnergyLevel, HOUR, SanctuaryItem, endOfDay, startOfDay } from '../data/adhdData';

type TodoT = [string, DomainSegment, EnergyLevel, number];

const TODOS: TodoT[] = [
  ["Reply to Priya's email", 'Work', 'Low Spoon', 5],
  ['Review pull request #214', 'Work', 'High Focus', 25],
  ['Write the weekly update', 'Work', 'Medium Flow', 15],
  ['Prepare slides for Thursday', 'Work', 'High Focus', 45],
  ['Book the big meeting room', 'Work', 'Low Spoon', 5],
  ['Clean up the backlog board', 'Work', 'Medium Flow', 25],
  ['Send the invoice to Northwind', 'Work', 'Low Spoon', 10],
  ['Draft the project brief', 'Work', 'High Focus', 45],
  ['Sketch a cover idea', 'Creative', 'Medium Flow', 25],
  ['Write 200 words of the blog post', 'Creative', 'High Focus', 25],
  ['Practise guitar', 'Creative', 'Medium Flow', 15],
  ['Organise the photo folder', 'Creative', 'Low Spoon', 10],
  ['Outline the next newsletter', 'Creative', 'Medium Flow', 25],
  ['Pay the electricity bill', 'Life Admin', 'Low Spoon', 5],
  ['Call the dentist', 'Life Admin', 'Low Spoon', 10],
  ['Put a wash on', 'Life Admin', 'Low Spoon', 5],
  ['Prep lunch for tomorrow', 'Life Admin', 'Medium Flow', 15],
  ['Water the plants', 'Life Admin', 'Low Spoon', 5],
  ['Tidy the desk', 'Life Admin', 'Low Spoon', 10],
  ['Renew library books', 'Quick Capture', 'Low Spoon', 10],
];

const NOTES: Array<[string, DomainSegment]> = [
  ['Idea: a bedtime alarm, not just a morning one', 'Creative'],
  ['Gift idea for Amu: a proper sketchbook', 'Life Admin'],
  ['Ask Rohan which keyboard he uses', 'Quick Capture'],
  ['Recipe: 10-minute noodles with an egg', 'Life Admin'],
  ['App idea: voice notes that file themselves', 'Creative'],
  ['Quote: you need a smaller next step, not more time', 'Creative'],
  ['Look up why body doubling works', 'Work'],
  ['Name for the newsletter: Small Steps', 'Creative'],
];

const ANCHORS: Array<[string, string, number]> = [
  ['Drink water', '#5BB8FF', 0.9],
  ['Move for 10 minutes', '#FF9A4D', 0.62],
  ['Read 5 pages', '#8BD17C', 0.7],
];

export function makeExample(now: number): { items: SanctuaryItem[]; events: ActivityEvent[]; anchors: Anchor[] } {
  let seed = 987654321;
  const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const todayStart = startOfDay(now);
  const items: SanctuaryItem[] = [];
  const events: ActivityEvent[] = [];
  const anchors: Anchor[] = [];
  let n = 0;
  const id = (p: string): string => `ex-${p}${++n}`;

  const log = (type: ActivityEvent['type'], at: number, extra: Partial<ActivityEvent> = {}): void => {
    events.push({ id: id('e'), type, at: Math.min(at, now - 1000), source: 'example', ...extra });
  };

  const make = (p: Pick<SanctuaryItem, 'title' | 'type' | 'domain' | 'energy' | 'timeEstimateMin' | 'createdAt'> & Partial<SanctuaryItem>): SanctuaryItem => {
    const it: SanctuaryItem = {
      id: id('i'), snippet: '', focusMinutesLogged: 0, status: 'Queued', updatedAt: p.createdAt,
      completedAt: null, dueAt: null, steps: [], source: 'example', ...p,
    };
    items.push(it);
    log('created', it.createdAt, { itemId: it.id, domain: it.domain, energy: it.energy, itemType: it.type });
    return it;
  };

  // Twelve weeks of ordinary days: quieter weekends, a late-morning peak, a second evening wind.
  for (let d = 83; d >= 1; d--) {
    const dayStart = todayStart - d * DAY;
    const dow = new Date(dayStart).getDay();
    const wins = dow === 0 || dow === 6 ? 1 + Math.floor(rnd() * 2) : 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < wins; k++) {
      const [title, domain, energy, est] = TODOS[Math.floor(rnd() * TODOS.length)];
      const created = Math.max(dayStart - Math.floor(rnd() * 4) * DAY, todayStart - 84 * DAY) + (8 + Math.floor(rnd() * 9)) * HOUR;
      const r = rnd();
      const doneHour = r < 0.55 ? 9 + Math.floor(rnd() * 3) : r < 0.8 ? 14 + Math.floor(rnd() * 4) : 20;
      let completed = dayStart + doneHour * HOUR + Math.floor(rnd() * 50) * 60000;
      if (completed < created) completed = created + 25 * 60000;
      const focus = rnd() < 0.5 ? (rnd() < 0.6 ? 15 : 25) : 0;
      const it = make({ title, domain, energy, timeEstimateMin: est, type: 'todo', createdAt: created, updatedAt: completed, completedAt: completed, status: 'Completed', focusMinutesLogged: focus, dueAt: endOfDay(created) });
      if (focus) log('focus', completed - focus * 60000, { itemId: it.id, value: focus, domain, energy });
      log('completed', completed, { itemId: it.id, domain, energy, itemType: 'todo' });
    }
    if (rnd() < 0.85) {
      const [title, domain] = NOTES[Math.floor(rnd() * NOTES.length)];
      const at = dayStart + (8 + Math.floor(rnd() * 13)) * HOUR;
      make({ title, domain, energy: 'Low Spoon', timeEstimateMin: 2, type: 'note', createdAt: at, updatedAt: at + HOUR, status: 'Filed' });
    }
  }

  // Today: two wins already, a realistic plan, one overdue goal and a small inbox.
  for (let k = 0; k < 2; k++) {
    const [title, domain, energy, est] = TODOS[k];
    const created = Math.max(todayStart + 2 * 60000, now - (4 + k * 3) * HOUR);
    const base = Math.max(todayStart + 3 * 60000, now - (k + 1) * 50 * 60000);
    const completed = Math.max(base, Math.min(created + 30 * 60000, now - 60000));
    const it = make({ title, domain, energy, timeEstimateMin: est, type: 'todo', createdAt: created, updatedAt: completed, completedAt: completed, status: 'Completed', focusMinutesLogged: k === 0 ? 15 : 0, dueAt: endOfDay(now) });
    if (k === 0) log('focus', completed - 15 * 60000, { itemId: it.id, value: 15, domain, energy });
    log('completed', completed, { itemId: it.id, domain, energy, itemType: 'todo' });
  }

  const plan: Array<[string, DomainSegment, EnergyLevel, number, number, number | null, string, string[]]> = [
    ['Send the invoice to Northwind', 'Work', 'Low Spoon', 10, 3, 0, 'Chase it if the number bounces.', ['Open the billing folder', 'Check the contact email', 'Send it and tick it off']],
    ['Call the dentist', 'Life Admin', 'Low Spoon', 10, 2, 0, 'Morning slots go fastest.', []],
    ['Write the weekly update', 'Work', 'Medium Flow', 15, 5, 0, 'Three bullets is enough.', []],
    ['Renew library books', 'Quick Capture', 'Low Spoon', 10, 76, -1, 'The online portal needs the card number.', []],
    ['Draft the project brief', 'Work', 'High Focus', 45, 120, 1, '', []],
    ['Prepare slides for Thursday', 'Work', 'High Focus', 45, 30, 1, '', []],
    ['Practise guitar', 'Creative', 'Medium Flow', 15, 150, null, '', []],
    ['Organise the photo folder', 'Creative', 'Low Spoon', 10, 170, null, '', []],
  ];
  for (const [title, domain, energy, est, hAgo, dueOff, snippet, steps] of plan) {
    const created = Math.max(todayStart + 2 * 60000, now - hAgo * HOUR);
    make({
      title, domain, energy, timeEstimateMin: est, type: 'todo', createdAt: created, updatedAt: created, snippet,
      dueAt: dueOff === null ? null : endOfDay(now + dueOff * DAY),
      steps: steps.map(text => ({ id: id('s'), text, done: false })),
    });
  }

  const inbox: Array<[string, DomainSegment, number]> = [
    ['Idea: a bedtime alarm, not just a morning one', 'Creative', 1],
    ['Ask Rohan which keyboard he uses', 'Quick Capture', 5],
    ['Recipe: 10-minute noodles with an egg', 'Life Admin', 30],
  ];
  for (const [title, domain, hAgo] of inbox) {
    const created = now - hAgo * HOUR;
    make({ title, domain, energy: 'Low Spoon', timeEstimateMin: 2, type: 'note', createdAt: created, updatedAt: created, status: 'Brain Dump' });
  }

  for (let d = 24; d >= 0; d--) {
    if (rnd() < 0.72) {
      log('mood', todayStart - d * DAY + (8 + Math.floor(rnd() * 4)) * HOUR, { value: Math.min(4, Math.max(0, Math.round(2.7 + (rnd() - 0.5) * 3.4))) });
    }
  }

  ANCHORS.forEach(([title, color]) => anchors.push({ id: id('a'), title, color, createdAt: todayStart - 40 * DAY, source: 'example' }));
  for (let d = 30; d >= 0; d--) {
    ANCHORS.forEach(([, , chance], i) => {
      if (rnd() < chance) log('habit', todayStart - d * DAY + (7 + Math.floor(rnd() * 13)) * HOUR + Math.floor(rnd() * 50) * 60000, { ref: anchors[i].id });
    });
  }

  events.sort((a, b) => a.at - b.at);
  return { items, events, anchors };
}
