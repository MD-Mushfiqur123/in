import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, KeyRound, ListPlus, Send, Sparkles, X } from 'lucide-react';
import type { ItemView } from '../data/adhdData';
import { AI_MODELS, chat, coachMessages, breakdownMessages, parsePlan, parseSteps, planMessages, type AiContext, type ChatMsg, type PlanEntry } from '../lib/ai';
import { pipLitePlan, pipLiteBreakdown, pipLiteCoach } from '../lib/pipLite';
import { SPRING, EXIT } from './Motion';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-[12px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)]';
const field = 'w-full rounded-[14px] border-2 border-transparent bg-[var(--surface2)] px-4 py-3 text-sm font-medium outline-none transition-all placeholder:font-bold placeholder:text-[var(--ink3)] focus:border-[var(--accent)]/50 focus:bg-[var(--surface)]';

interface StuckItem { id: string; title: string; timeEstimateMin: number; energy: string }

export function PipAI({ open, onClose, apiKey, model, onSaveKey, onSaveModel, ctx, todos, stuckItem, wakingHour, onApplyPlan, onAddSteps }: {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  model: string;
  onSaveKey: (key: string) => void;
  onSaveModel: (model: string) => void;
  ctx: AiContext;
  todos: ItemView[];
  stuckItem: StuckItem | null;
  wakingHour: number;
  onApplyPlan: (entries: PlanEntry[]) => void;
  onAddSteps: (itemId: string, steps: string[]) => void;
}) {
  const [keyDraft, setKeyDraft] = useState('');
  const [history, setHistory] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanEntry[] | null>(null);
  const [pendingSteps, setPendingSteps] = useState<{ itemId: string; steps: string[] } | null>(null);
  const [lite, setLite] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) { setKeyDraft(''); setError(null); setPlan(null); setPendingSteps(null); } }, [open]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [history, busy]);

  const titles = todos.map(t => t.title);
  const send = async (text: string, mode: 'coach' | 'plan' | 'breakdown' = 'coach') => {
    if ((!apiKey && !lite) || busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    setPlan(null);
    setPendingSteps(null);
    const shown: ChatMsg[] = [...history, { role: 'user', content: text }];
    setHistory(shown);
    try {
      if (!apiKey) {
        const reply = mode === 'plan' ? pipLitePlan(ctx, todos, wakingHour)
          : mode === 'breakdown' && stuckItem ? pipLiteBreakdown(stuckItem)
          : pipLiteCoach(text, ctx, todos, stuckItem);
        setHistory([...shown, { role: 'assistant', content: reply }]);
        if (mode === 'plan') {
          const entries = parsePlan(reply, titles);
          if (entries.length) setPlan(entries);
        }
        if (mode === 'breakdown' && stuckItem) {
          const steps = parseSteps(reply);
          if (steps.length) setPendingSteps({ itemId: stuckItem.id, steps });
        }
        setBusy(false);
        return;
      }
      const msgs = mode === 'plan' ? planMessages(ctx, todos, wakingHour)
        : mode === 'breakdown' && stuckItem ? breakdownMessages(stuckItem)
        : coachMessages(ctx, history, text);
      const reply = await chat(apiKey, model, msgs);
      setHistory([...shown, { role: 'assistant', content: reply }]);
      if (mode === 'plan') {
        const entries = parsePlan(reply, titles);
        if (entries.length) setPlan(entries);
      }
      if (mode === 'breakdown' && stuckItem) {
        const steps = parseSteps(reply);
        if (steps.length) setPendingSteps({ itemId: stuckItem.id, steps });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setHistory(shown);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    setDraft('');
    void send(t);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(34,27,22,0.42)] p-0 sm:p-6" onClick={onClose}>
          <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0, transition: EXIT }} transition={SPRING}
            className="flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-[24px] border border-[var(--line)] bg-[var(--bg)] sm:rounded-[24px]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><Sparkles className="h-4.5 w-4.5" /></span>
                <div>
                  <p className="text-[17px] font-semibold leading-tight">Pip AI</p>
                  <p className="text-[11px] font-bold text-[var(--ink3)]">{lite && !apiKey ? 'Pip Lite · offline, no key needed' : 'Powered by your own Mistral key · key stays on this device'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select value={model} onChange={e => onSaveModel(e.target.value)} aria-label="Mistral model" style={lite && !apiKey ? { display: 'none' } : undefined}
                  className="hidden rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink)] outline-none cursor-pointer sm:block">
                  {AI_MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                <button type="button" onClick={onClose} aria-label="Close Pip AI" className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
            </div>

            {!apiKey && !lite ? (
              <div className="p-5 sm:p-6">
                <button type="button" onClick={() => setLite(true)} className={`${primary} w-full`}>
                  <Sparkles className="h-4 w-4" /> Chat with Pip Lite — free, offline, no key
                </button>
                <p className="mt-3 text-[12px] font-bold leading-relaxed text-[var(--ink2)]">
                  Pip Lite plans your day, picks your next step, and shrinks stuck tasks using your own data — nothing leaves this device.
                </p>
                <div className="mt-5 border-t border-[var(--line)] pt-4">
                  <p className="text-[13px] font-bold text-[var(--ink)]">Want the full Pip? Bring your own Mistral key.</p>
                  <p className="mt-1.5 text-[12px] font-bold leading-relaxed text-[var(--ink2)]">
                    Pip uses the Mistral API directly from your browser. The key is saved only in this app on this device and is never sent anywhere except Mistral.
                    Grab a free key at <a href="https://console.mistral.ai/" target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">console.mistral.ai</a>.
                  </p>
                  <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (keyDraft.trim()) onSaveKey(keyDraft.trim()); }}>
                    <input type="password" value={keyDraft} onChange={e => setKeyDraft(e.target.value)} placeholder="Paste your API key" autoComplete="off" className={field} />
                    <button type="submit" disabled={!keyDraft.trim()} className={`${primary} shrink-0`}><KeyRound className="h-4 w-4" /> Save</button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  {history.length === 0 && (
                    <div className="space-y-3">
                      <p className="rounded-[14px] bg-[var(--surface2)] p-4 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                        Hey{ctx.name ? ` ${ctx.name}` : ''}! I can plan your day, shrink a scary task, or just figure out what to do next. What would help?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={ghost} onClick={() => void send('Plan my day for me.', 'plan')}><CalendarClock className="h-3.5 w-3.5" /> Plan my day</button>
                        <button type="button" className={ghost} onClick={() => void send("I don't know what to do next. Pick for me and keep it tiny.")}>What next?</button>
                        {stuckItem && <button type="button" className={ghost} onClick={() => void send(`Break "${stuckItem.title}" into tiny steps.`, 'breakdown')}><ListPlus className="h-3.5 w-3.5" /> Break down "{stuckItem.title.slice(0, 24)}"</button>}
                        <button type="button" className={ghost} onClick={() => void send('Cheer me on — today felt heavy.')}>Cheer me on</button>
                      </div>
                    </div>
                  )}
                  {history.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <p className={`max-w-[85%] whitespace-pre-wrap rounded-[16px] px-4 py-2.5 text-[13px] font-medium leading-relaxed ${m.role === 'user' ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--surface2)] text-[var(--ink)]'}`}>{m.content}</p>
                    </div>
                  ))}
                  {busy && <p className="text-[12px] font-bold text-[var(--ink3)]">Pip is thinking…</p>}
                  {error && <p className="rounded-[14px] bg-[var(--red-soft,#FBEAEA)] p-3 text-[12px] font-bold text-[var(--red)]">{error}</p>}
                  {plan && plan.length > 0 && (
                    <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface2)] p-4">
                      <p className="text-[13px] font-semibold">Suggested plan</p>
                      <ul className="mt-2 space-y-1">
                        {plan.map((p, i) => (
                          <li key={i} className="mono text-[12px] font-semibold text-[var(--ink2)]">{String(p.hour).padStart(2, '0')}:{String(p.minute).padStart(2, '0')} → {p.title}</li>
                        ))}
                      </ul>
                      <button type="button" className={`${primary} mt-3`} onClick={() => { onApplyPlan(plan); setPlan(null); }}>
                        <CalendarClock className="h-4 w-4" /> Put it on my schedule
                      </button>
                    </div>
                  )}
                  {pendingSteps && (
                    <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface2)] p-4">
                      <p className="text-[13px] font-semibold">Tiny steps ready</p>
                      <ul className="mt-2 space-y-1">
                        {pendingSteps.steps.map((s, i) => <li key={i} className="text-[12px] font-medium text-[var(--ink2)]">· {s}</li>)}
                      </ul>
                      <button type="button" className={`${primary} mt-3`} onClick={() => { onAddSteps(pendingSteps.itemId, pendingSteps.steps); setPendingSteps(null); }}>
                        <ListPlus className="h-4 w-4" /> Add to the task
                      </button>
                    </div>
                  )}
                </div>
                <form onSubmit={submit} className="flex items-center gap-2 border-t border-[var(--line)] p-3">
                  <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Tell Pip anything…" maxLength={500} className={field} />
                  <button type="submit" disabled={!draft.trim() || busy} aria-label="Send" className={`${primary} shrink-0 !px-3.5`}><Send className="h-4 w-4" /></button>
                </form>
                <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2">
                  <span className="text-[11px] font-bold text-[var(--ink3)]">Model: {model}</span>
                  <button type="button" onClick={() => onSaveKey('')} className="text-[11px] font-bold text-[var(--ink3)] hover:text-[var(--red)] cursor-pointer">Remove key</button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
