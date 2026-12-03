import { extractTags, type EnergyLevel, type ItemType, type Plan } from '../data/adhdData';

/** What flow. understood from a free-text capture. Everything except the title is optional. */
export interface ParsedCapture {
  title: string;
  type: ItemType | null;
  plan: Plan | null;
  minutes: number | null;
  energy: EnergyLevel | null;
  tags: string[];
  /** Short, human-readable chips for the "Understood" preview */
  understood: string[];
}

const PHRASE_MINUTES: Record<string, number> = {
  'half an hour': 30,
  'half hour': 30,
  'an hour': 60,
  'one hour': 60,
  'a few minutes': 5,
  'a couple of minutes': 2,
};

const take = (text: string, re: RegExp): string => text.replace(re, ' ');

/**
 * Understands things like
 *   "Call dentist tomorrow 10m !high #health"
 *   "note: idea for bedtime alarm"
 *   "Reply to Sam 2 min today"
 * Only tokens that are actually present are returned; the form's current choices fill the rest.
 */
export function parseCapture(raw: string): ParsedCapture {
  const understood: string[] = [];
  let text = raw.trim();
  let type: ItemType | null = null;
  let plan: Plan | null = null;
  let minutes: number | null = null;
  let energy: EnergyLevel | null = null;

  const note = /^(?:note|idea|thought|remember)\s*[:\-]\s*/i.exec(text);
  if (note) {
    type = 'note';
    text = text.slice(note[0].length).trim();
    understood.push('Note');
  }

  for (const [phrase, mins] of Object.entries(PHRASE_MINUTES)) {
    const re = new RegExp(`\\b${phrase}\\b`, 'i');
    if (re.test(text)) {
      minutes = mins;
      text = take(text, re);
      break;
    }
  }
  if (minutes === null) {
    const re = /\b(\d+)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours)\b/i;
    const m = re.exec(text);
    if (m) {
      const n = Number(m[1]);
      minutes = /^h/i.test(m[2]) ? n * 60 : n;
      text = take(text, re);
    }
  }
  if (minutes !== null) {
    minutes = Math.min(480, Math.max(1, minutes));
    understood.push(`${minutes} min`);
  }

  if (/\b(tomorrow|tmr|tmrw)\b/i.test(text)) {
    plan = 'tomorrow';
    text = take(text, /\b(tomorrow|tmr|tmrw)\b/i);
  } else if (/\b(someday|eventually|sometime later|later on)\b/i.test(text)) {
    plan = 'someday';
    text = take(text, /\b(someday|eventually|sometime later|later on)\b/i);
  } else if (/\b(today|tonight|asap)\b/i.test(text)) {
    plan = 'today';
    text = take(text, /\b(today|tonight|asap)\b/i);
  }
  if (plan) understood.push(plan.charAt(0).toUpperCase() + plan.slice(1));

  const energyRules: Array<[RegExp, EnergyLevel]> = [
    [/(?:^|\s)(!!|!high|!important|important|urgent)(?=\s|$)/i, 'High Focus'],
    [/(?:^|\s)(!low|easy|tiny|trivial)(?=\s|$)/i, 'Low Spoon'],
    [/(?:^|\s)(!med|!medium|medium)(?=\s|$)/i, 'Medium Flow'],
  ];
  for (const [re, level] of energyRules) {
    if (re.test(text)) {
      energy = level;
      text = take(text, re);
      understood.push(level);
      break;
    }
  }

  const tagged = extractTags(text);
  text = tagged.title;
  for (const t of tagged.tags) understood.push(`#${t}`);

  text = text.replace(/\s{2,}/g, ' ').replace(/^[\s,;.!:–—-]+|[\s,;.!:–—-]+$/g, '').trim();
  return { title: text || raw.trim(), type, plan, minutes, energy, tags: tagged.tags, understood };
}
