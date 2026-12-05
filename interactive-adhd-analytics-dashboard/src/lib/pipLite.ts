import type { ItemView } from '../data/adhdData';
import type { AiContext } from './ai';

const CHEERS = [
  'Heavy days are allowed. You still showed up — that counts.',
  'Low energy is not a failure. Pick the tiniest thing and let that be the whole win today.',
  'You do not have to feel motivated first. Action comes first, the feeling follows.',
  'One small step now beats a perfect plan later.',
];

const TIPS = [
  'Try the 2-minute rule: shrink the task until starting costs almost nothing.',
  'Body doubling helps — open a booster and let Pip sit with you while you work.',
  'Park every stray thought in the brain dump inbox. Sort it later, not now.',
  'Pick one thing, close your tabs, and let the timer hold the frame for you.',
  'Stand up, drink some water, and come back. Brains focus better hydrated.',
];

const pick = (list: string[], seed: number) => list[Math.abs(seed) % list.length];

const fmt = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

export function pipLitePlan(ctx: AiContext, todos: ItemView[], wakingHour: number): string {
  const open = todos.slice(0, 8);
  if (open.length === 0) {
    return [
      `Your plate is clear${ctx.name ? `, ${ctx.name}` : ''} — no open goals to schedule.`,
      ctx.streak > 0 ? `Keep the ${ctx.streak}-day streak warm with one 30-minute focus block.` : 'Add one small goal, and I will fit it into your day.',
    ].join(' ');
  }
  let h = Math.max(wakingHour + 1, new Date().getHours() + (new Date().getMinutes() > 30 ? 2 : 1));
  const lines: string[] = [];
  const planParts: string[] = [];
  const lunchAt = Math.min(Math.max(h, 12), 14);
  let lunchDone = false;
  for (const t of open) {
    if (!lunchDone && h >= lunchAt) {
      lines.push(`${fmt(h, 0)} → Lunch + a real break.`);
      lunchDone = true;
      h += 1;
    }
    const len = Math.max(25, Math.min(t.timeEstimateMin || 30, 90));
    lines.push(`${fmt(h, 0)} → ${t.title} (${len} min).`);
    planParts.push(`${fmt(h, 0)} -> ${t.title}`);
    h += Math.ceil(len / 60);
    if (h >= 22) break;
  }
  if (!lunchDone) lines.splice(Math.floor(lines.length / 2), 0, `${fmt(lunchAt, 30)} → Lunch + a real break.`);
  return [
    `Here is a realistic plan for today${ctx.name ? `, ${ctx.name}` : ''}. Focus blocks first, breaks in between:`,
    '',
    ...lines,
    '',
    'Tap Apply plan to drop these into your schedule. Swap anything that feels wrong — plans serve you, not the reverse.',
    `PLAN: ${planParts.join('; ')}`,
  ].join('\n');
}

export function pipLiteBreakdown(item: { title: string; timeEstimateMin: number }): string {
  const short = item.title.length > 40 ? `${item.title.slice(0, 40)}…` : item.title;
  const steps = [
    `Set up only the first thing "${short}" needs — one tab, one file, one place.`,
    'Do just the first 2 minutes. Starting badly still counts as starting.',
    'Finish the smallest visible piece — something you can point at.',
    item.timeEstimateMin >= 45
      ? 'Take a 5-minute breather at the halfway mark, then do one more piece.'
      : 'Do one more piece if energy allows, then stop while it still feels easy.',
    'Mark it done or shrink what is left. Momentum survives imperfect endings.',
  ];
  return steps.join('\n');
}

export function pipLiteCoach(text: string, ctx: AiContext, todos: ItemView[], stuckItem: { title: string } | null): string {
  const t = text.toLowerCase();
  const name = ctx.name ? `, ${ctx.name}` : '';
  if (/\b(hi|hello|hey|yo)\b/.test(t) && t.length < 24) {
    return `Hey${name}! Pip Lite here — fully offline, no key needed. I can sketch a plan, pick your next step, or shrink a stuck task. What would help?`;
  }
  if (/(cheer|heavy|tired|exhaust|sad|down|hard|rough|overwhelm|burn)/.test(t)) {
    return `${pick(CHEERS, text.length)} ${ctx.winsToday > 0 ? `You already have ${ctx.winsToday} win${ctx.winsToday === 1 ? '' : 's'} today.` : 'Nothing is on the board yet — that is fine, the day is long.'} Want me to pick one tiny next step?`;
  }
  if (/(what next|next\?|pick|don.?t know|stuck|where.*start|start with)/.test(t)) {
    const open = todos.filter(x => ctx.openToday.includes(x.title));
    const candidate = (open[0] ?? todos[0] ?? null);
    if (!candidate) return `Nothing is queued${name}. Add one small goal — I suggest something under 15 minutes — and the ring will fill from there.`;
    return `Start with "${candidate.title}" (${candidate.timeEstimateMin || 30} min). It is the next thing up — press Focus on one thing and let the timer hold the frame. ${stuckItem ? `If "${stuckItem.title.slice(0, 30)}" feels heavy, ask me to break it down.` : ''}`;
  }
  if (/(break|smaller|shrink|split|steps)/.test(t) && stuckItem) {
    return `I can split "${stuckItem.title.slice(0, 40)}" into tiny starter steps — tap the Break down button above, or ask me again with it as today's stuck task.`;
  }
  if (/(plan|schedule|day)/.test(t)) {
    return 'Tap "Plan my day" above and I will sketch a realistic schedule from your open goals — no key needed.';
  }
  if (/(focus|concentrat|distract)/.test(t)) {
    return 'For focus: pick one goal, set the timer, and use the wander button whenever your mind drifts — each tap teaches you your distraction patterns.';
  }
  if (/(streak|forest|tree|pip level|xp|badge|egg)/.test(t)) {
    return ctx.streak > 0
      ? `Your focus streak is ${ctx.streak} day${ctx.streak === 1 ? '' : 's'}. One 30-minute focus block keeps it alive — your island is waiting.`
      : 'No streak yet — one focus session today starts it, and every 30 minutes plants a tree on your island.';
  }
  const openCount = todos.length;
  return `${pick(TIPS, text.length)} ${openCount > 0 ? `You have ${openCount} goal${openCount === 1 ? '' : 's'} waiting — one of them is smaller than it feels.` : 'The board is clear — add something small whenever you like.'}`;
}
