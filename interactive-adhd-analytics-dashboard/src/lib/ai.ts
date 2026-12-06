import type { ItemView } from '../data/adhdData';

export interface ChatMsg { role: 'user' | 'assistant' | 'system'; content: string }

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

interface WireMsg {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
}

interface RawReply {
  content: string | null;
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
}

async function callProvider(providerId: AiProviderId, apiKey: string, model: string, messages: WireMsg[], tools?: unknown[], maxTokens = 700): Promise<RawReply> {
  const provider = aiProvider(providerId);
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = typeof location !== 'undefined' ? location.origin : 'https://flow.app';
    headers['X-Title'] = 'flow';
  }
  const body: Record<string, unknown> = { model, messages, temperature: 0.6, max_tokens: maxTokens };
  if (tools?.length) body.tools = tools;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 45000);
  let res: Response;
  try {
    res = await fetch(`${provider.base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw new Error(`${provider.label} took too long to answer. Try again.`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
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
    if (/tool|function/i.test(detail) && [400, 404, 422].includes(res.status))
      throw new Error(`${provider.label}: this model can't call tools. Pick a tool-capable model (see the note in Settings).`);
    throw new Error(`${provider.label} API error: ${detail}`);
  }
  const data = await res.json();
  const msg = data?.choices?.[0]?.message;
  if (!msg || (typeof msg.content !== 'string' || !msg.content.trim()) && !msg.tool_calls?.length) throw new Error('Empty response from the model.');
  return { content: typeof msg.content === 'string' ? msg.content : null, tool_calls: msg.tool_calls };
}

export async function chat(providerId: AiProviderId, apiKey: string, model: string, messages: ChatMsg[], maxTokens = 700): Promise<string> {
  const reply = await callProvider(providerId, apiKey, model, messages.map(m => ({ role: m.role, content: m.content })), undefined, maxTokens);
  return (reply.content ?? '').trim();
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
  'You have REAL tools that perform actions in the app immediately: add_goal, add_note, complete_goal, start_focus, schedule_goals, add_steps, log_mood, delete_goal, shrink_goal, toggle_anchor, set_daily_goal, get_progress.',
  'When the user asks for an action (add, save, capture, complete, finish, start, schedule, plan, break down, log how they feel), you MUST emit a tool call in this reply. Calling the tool IS how the thing gets done.',
  'NEVER claim you did something without a tool result proving it. Text like "Added!" without a tool call is a lie. If you cannot call a tool, say honestly that it did not happen.',
  'Only complete goals the user clearly says are done. Only use goal titles from the provided context list when completing, scheduling, or breaking down.',
  'After tool results come back, reply with one short warm sentence confirming what actually happened based on the tool output. Never invent results.',
].join('\n');

export function coachMessages(ctx: AiContext, history: ChatMsg[], userText: string): ChatMsg[] {
  return [
    { role: 'system', content: `${SYSTEM}\n\nCurrent context:\n${contextBlock(ctx)}` },
    ...history.filter(m => m.role !== 'system').slice(-8),
    { role: 'user', content: userText },
  ];
}

export const AI_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'add_goal',
      description: 'Add a new goal or task to the planner. Use whenever the user wants to capture, add, or plan a task.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short goal title, max 80 characters' },
          minutes: { type: 'integer', description: 'Estimated minutes (2-120), default 10' },
          energy: { type: 'string', enum: ['High Focus', 'Medium Flow', 'Low Spoon'], description: 'Energy the task needs, default Medium Flow' },
          when: { type: 'string', enum: ['today', 'tomorrow', 'someday'], description: 'When it should be done, default today' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_note',
      description: 'Save a loose thought or idea into the brain dump inbox as an unsorted note.',
      parameters: {
        type: 'object',
        properties: { text: { type: 'string', description: 'The thought to keep, max 160 characters' } },
        required: ['text'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'complete_goal',
      description: 'Mark one of the user\u2019s existing goals as done. Only call when the user clearly says they finished it.',
      parameters: {
        type: 'object',
        properties: { title: { type: 'string', description: 'Goal title, or a distinctive part of it' } },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'start_focus',
      description: 'Open the focus timer on a goal and start a focus session right away.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Goal title, or empty for the app\u2019s top suggested goal' },
          minutes: { type: 'integer', enum: [2, 5, 15, 25, 45], description: 'Timer length in minutes' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'schedule_goals',
      description: 'Put existing goals on the visual day schedule at specific hours. Use when asked to plan or schedule the day.',
      parameters: {
        type: 'object',
        properties: {
          entries: {
            type: 'array',
            description: 'At most 6 entries, ascending times, only existing goal titles.',
            items: {
              type: 'object',
              properties: {
                hour: { type: 'integer', description: 'Hour of day 0-23' },
                title: { type: 'string', description: 'Existing goal title' },
              },
              required: ['hour', 'title'],
            },
          },
        },
        required: ['entries'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_steps',
      description: 'Break a goal into tiny starter steps and attach them to it. Each step doable in 2-10 minutes, 3-5 steps.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Existing goal title' },
          steps: { type: 'array', items: { type: 'string' }, description: 'The tiny steps' },
        },
        required: ['title', 'steps'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_mood',
      description: 'Log how the user says they feel right now. 1 = really rough, 3 = okay, 5 = great.',
      parameters: {
        type: 'object',
        properties: { mood: { type: 'integer', description: '1-5' } },
        required: ['mood'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_goal',
      description: 'Delete a goal the user clearly wants removed. Only call when the user explicitly asks to delete/remove it. The app shows an undo toast afterwards.',
      parameters: {
        type: 'object',
        properties: { title: { type: 'string', description: 'Goal title, or a distinctive part of it' } },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'shrink_goal',
      description: 'Shrink a too-big, scary goal to a 2-minute first step with Low Spoon energy. Use when the user says a task feels too big or they are stuck on it.',
      parameters: {
        type: 'object',
        properties: { title: { type: 'string', description: 'Goal title, or a distinctive part of it' } },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'toggle_anchor',
      description: 'Check off one of the daily anchors (tiny daily routine) as done for today.',
      parameters: {
        type: 'object',
        properties: { title: { type: 'string', description: 'Anchor title, or a distinctive part of it' } },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_daily_goal',
      description: 'Change the daily win goal (how many wins per day, 1-10). Use when the user wants their daily goal easier or harder.',
      parameters: {
        type: 'object',
        properties: { count: { type: 'integer', description: 'New daily win goal, 1-10' } },
        required: ['count'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_progress',
      description: 'Read the current progress: wins today, streak, daily goal, open goals, total focus minutes. Call before answering questions about how the user is doing.',
      parameters: { type: 'object', properties: {} },
    },
  },
];

let orToolCache: { at: number; ids: Set<string> } | null = null;

export async function openRouterToolSupport(model: string): Promise<boolean | null> {
  try {
    if (!orToolCache || Date.now() - orToolCache.at > 10 * 60 * 1000) {
      const res = await fetch('https://openrouter.ai/api/v1/models');
      if (!res.ok) return null;
      const data = await res.json();
      const ids = new Set<string>();
      for (const m of data?.data ?? []) {
        if (Array.isArray(m?.supported_parameters) && m.supported_parameters.includes('tools')) ids.add(String(m.id));
      }
      orToolCache = { at: Date.now(), ids };
    }
    return orToolCache.ids.has(model);
  } catch { return null; }
}

export interface AgentAction { name: string; args: Record<string, unknown> }
export interface AgentResult { text: string; actions: AgentAction[] }

export async function runAgent(
  providerId: AiProviderId,
  apiKey: string,
  model: string,
  messages: ChatMsg[],
  execute: (name: string, args: Record<string, unknown>) => Promise<string>,
  maxTokens = 700,
): Promise<AgentResult> {
  const convo: WireMsg[] = messages.map(m => ({ role: m.role, content: m.content }));
  const actions: AgentAction[] = [];
  const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content ?? '';
  const wantsAction = /\b(add|create|make|capture|save|complete|finish|done|start|begin|focus|schedule|plan|break\s?down|steps?|log|mood|delete|remove|shrink|anchor|goal|remind)\b/i.test(lastUser);
  let nudged = false;
  for (let round = 0; round < 4; round++) {
    const reply = await callProvider(providerId, apiKey, model, convo, AI_TOOLS, maxTokens);
    const calls = reply.tool_calls ?? [];
    if (!calls.length) {
      if (round === 0 && wantsAction && !nudged) {
        nudged = true;
        convo.push({ role: 'assistant', content: reply.content ?? '' });
        convo.push({ role: 'user', content: 'Do not describe the action and do not claim it was done. Call the matching tool now to actually perform it.' });
        continue;
      }
      return { text: (reply.content ?? '').trim(), actions };
    }
    convo.push({ role: 'assistant', content: reply.content ?? '', tool_calls: calls });
    for (const c of calls) {
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(c.function?.arguments || '{}'); } catch { /* keep empty */ }
      let out: string;
      try { out = await execute(c.function?.name ?? '', args); }
      catch (e) { out = JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) }); }
      actions.push({ name: c.function?.name ?? 'unknown', args });
      convo.push({ role: 'tool', tool_call_id: c.id || `call_${actions.length}`, content: out });
    }
  }
  const final = await callProvider(providerId, apiKey, model, convo, undefined, maxTokens);
  return { text: (final.content ?? '').trim(), actions };
}

export function breakdownMessages(item: { title: string; timeEstimateMin: number; energy: string }): ChatMsg[] {
  return [
    {
      role: 'system',
      content: [
        'You are Pip, an ADHD coach. Break this task into 3-5 tiny starter steps, each doable in 2-10 minutes.',
        'Reply with ONLY the steps, one per line, no numbering, no extra words.',
        `Task: ${item.title}. Estimated size: ${item.timeEstimateMin} minutes. Typical energy: ${item.energy}.`,
      ].join('\n'),
    },
  ];
}



export function planMessages(ctx: AiContext, todos: ItemView[], wakingHour: number): ChatMsg[] {
  const list = todos.slice(0, 10).map(t => `- ${t.title} (${t.timeEstimateMin}min, ${t.energy})`);
  return [
    {
      role: 'system',
      content: [
        SYSTEM,
        `Context:\n${contextBlock(ctx)}`,
        'Plan today for this person using only the goals below.',
        `The day is realistic: assume ${wakingHour}:00 is a good start, include a lunch break, keep total scheduled under 6 hours.`,
        `Goals:\n${list.join('\n')}`,
        'Use the schedule_goals tool to put the goals on the day schedule (at most 6 entries, ascending hours), then reply with a two-line summary of the plan.',
      ].join('\n\n'),
    },
  ];
}
