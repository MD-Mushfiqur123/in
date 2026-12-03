import type { ItemView } from '../data/adhdData';

export interface ChatMsg { role: 'user' | 'assistant'; content: string }

export const AI_MODELS = [
  { value: 'mistral-small-latest', label: 'Mistral Small — fast & cheap' },
  { value: 'mistral-medium-latest', label: 'Mistral Medium — balanced' },
  { value: 'mistral-large-latest', label: 'Mistral Large — sharpest' },
];

const ENDPOINT = 'https://api.mistral.ai/v1/chat/completions';

export async function chat(apiKey: string, model: string, messages: ChatMsg[], maxTokens = 700): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature: 0.6, max_tokens: maxTokens }),
  });
  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      const data = await res.json();
      if (data?.message) detail = data.message;
      else if (data?.detail) detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    } catch { /* keep status */ }
    if (res.status === 401) throw new Error('API key rejected. Double-check the key in Settings.');
    if (res.status === 429) throw new Error('Rate limit reached. Try again in a moment.');
    throw new Error(`Mistral API error: ${detail}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Empty response from the model.');
  return text.trim();
}

export interface AiContext {
  name: string;
  dailyGoal: number;
  winsToday: number;
  streak: number;
  mood: string;
  energy: string | null;
  openToday: string[];
  backlog: string[];
  anchorsDue: string[];
}

export function contextBlock(ctx: AiContext): string {
  return [
    `Name: ${ctx.name || 'friend'}. Daily goal: ${ctx.dailyGoal} wins. Wins today: ${ctx.winsToday}. Streak: ${ctx.streak} days.`,
    `Mood: ${ctx.mood}. Energy: ${ctx.energy ?? 'not logged'}.`,
    `Today's open goals: ${ctx.openToday.length ? ctx.openToday.join(' | ') : 'none'}.`,
    ctx.backlog.length ? `Backlog: ${ctx.backlog.join(' | ')}.` : '',
    ctx.anchorsDue.length ? `Anchors still open today: ${ctx.anchorsDue.join(' | ')}.` : 'All anchors done today.',
  ].filter(Boolean).join('\n');
}

const SYSTEM = [
  'You are Pip, a warm, concise ADHD coach inside a personal planner app.',
  'Rules: keep answers under 130 words. No medical advice. No shame, no "just focus".',
  'Suggest ONE tiny concrete next action. Celebrate effort, not perfection.',
  'When asked to plan the day, reply with a short plan first, then a final line in this exact format:',
  'PLAN: {time HH:MM -> task title} separated by " ; ". Example: PLAN: 09:00 -> Draft the project plan ; 11:00 -> Reply to Priya',
  'Only use task titles from the provided list, at most 6 entries, ascending times.',
].join('\n');

export function coachMessages(ctx: AiContext, history: ChatMsg[], userText: string): ChatMsg[] {
  return [
    { role: 'user', content: `${SYSTEM}\n\nCurrent context:\n${contextBlock(ctx)}` },
    ...history.slice(-8),
    { role: 'user', content: userText },
  ];
}

export interface PlanEntry { hour: number; minute: number; title: string }

export function parsePlan(text: string, titles: string[]): PlanEntry[] {
  const match = text.match(/PLAN:(.+)$/im);
  if (!match) return [];
  const lower = titles.map(t => t.toLowerCase());
  const out: PlanEntry[] = [];
  for (const part of match[1].split(';')) {
    const m = part.trim().match(/^(\d{1,2}):(\d{2})\s*(?:->|→|to|-)\s*(.+)$/i);
    if (!m) continue;
    const hour = Number(m[1]);
    const minute = Number(m[2]);
    if (!Number.isFinite(hour) || hour < 0 || hour > 23 || !Number.isFinite(minute)) continue;
    const title = m[3].trim();
    const idx = lower.findIndex(t => t === title.toLowerCase() || t.includes(title.toLowerCase()) || title.toLowerCase().includes(t));
    if (idx === -1) continue;
    out.push({ hour, minute, title: titles[idx] });
  }
  return out;
}

export function breakdownMessages(item: { title: string; timeEstimateMin: number; energy: string }): ChatMsg[] {
  return [
    {
      role: 'user',
      content: [
        'You are Pip, an ADHD coach. Break this task into 3-5 tiny starter steps, each doable in 2-10 minutes.',
        'Reply with ONLY the steps, one per line, no numbering, no extra words.',
        `Task: ${item.title}. Estimated size: ${item.timeEstimateMin} minutes. Typical energy: ${item.energy}.`,
      ].join('\n'),
    },
  ];
}

export function parseSteps(text: string): string[] {
  return text.split('\n').map(s => s.replace(/^[-*\d.)\s]+/, '').trim()).filter(s => s.length > 1).slice(0, 5).map(s => s.slice(0, 120));
}

export function planMessages(ctx: AiContext, todos: ItemView[], wakingHour: number): ChatMsg[] {
  const list = todos.slice(0, 10).map(t => `- ${t.title} (${t.timeEstimateMin}min, ${t.energy})`);
  return [
    {
      role: 'user',
      content: [
        SYSTEM,
        `Context:\n${contextBlock(ctx)}`,
        'Plan today for this person using only the goals below.',
        `The day is realistic: assume ${wakingHour}:00 is a good start, include a lunch break, keep total scheduled under 6 hours.`,
        `Goals:\n${list.join('\n')}`,
        'End with the PLAN: line.',
      ].join('\n\n'),
    },
  ];
}
