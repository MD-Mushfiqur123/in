import type { ItemView } from '../data/adhdData';

export interface ChatMsg { role: 'user' | 'assistant'; content: string }

export type AiProviderId = 'mistral' | 'groq' | 'gemini' | 'openrouter';

export interface AiModel { value: string; label: string }

export interface AiProvider {
  id: AiProviderId;
  label: string;
  base: string;
  models: AiModel[];
  keyUrl: string;
  keyLabel: string;
  note?: string;
}

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: 'mistral', label: 'Mistral', base: 'https://api.mistral.ai/v1',
    models: [
      { value: 'mistral-small-latest', label: 'Mistral Small — fast & cheap' },
      { value: 'mistral-medium-latest', label: 'Mistral Medium — balanced' },
      { value: 'mistral-large-latest', label: 'Mistral Large — sharpest' },
    ],
    keyUrl: 'https://console.mistral.ai/', keyLabel: 'console.mistral.ai',
  },
  {
    id: 'groq', label: 'Groq', base: 'https://api.groq.com/openai/v1',
    models: [
      { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B — smart & very fast' },
      { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B — instant' },
    ],
    keyUrl: 'https://console.groq.com/keys', keyLabel: 'console.groq.com',
    note: 'Groq is generous but free-tier busy — if a request fails, retry or try Gemini.',
  },
  {
    id: 'gemini', label: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: [
      { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash — balanced' },
      { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite — fastest' },
      { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro — sharpest' },
    ],
    keyUrl: 'https://aistudio.google.com/apikey', keyLabel: 'aistudio.google.com',
    note: 'Big free daily quota — a great pick if another provider is rate-limited.',
  },
  {
    id: 'openrouter', label: 'OpenRouter', base: 'https://openrouter.ai/api/v1',
    models: [],
    keyUrl: 'https://openrouter.ai/keys', keyLabel: 'openrouter.ai',
    note: 'Paste any model id ending in ":free" from openrouter.ai/models — the free list changes often.',
  },
];

export const AI_PROVIDER_IDS = AI_PROVIDERS.map(p => p.id);

export const aiProvider = (id: AiProviderId): AiProvider => AI_PROVIDERS.find(p => p.id === id) ?? AI_PROVIDERS[0];

export async function chat(providerId: AiProviderId, apiKey: string, model: string, messages: ChatMsg[], maxTokens = 700): Promise<string> {
  const provider = aiProvider(providerId);
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = typeof location !== 'undefined' ? location.origin : 'https://flow.app';
    headers['X-Title'] = 'flow';
  }
  const res = await fetch(`${provider.base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, temperature: 0.6, max_tokens: maxTokens }),
  });
  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      const data = await res.json();
      if (data?.message) detail = data.message;
      else if (data?.error?.message) detail = data.error.message;
      else if (data?.detail) detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    } catch { /* keep status */ }
    if (res.status === 401) throw new Error(`${provider.label} rejected the API key. Double-check it in Settings.`);
    if (res.status === 429) throw new Error(`${provider.label} rate limit reached. Try again in a moment, or switch provider in Settings.`);
    throw new Error(`${provider.label} API error: ${detail}`);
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
