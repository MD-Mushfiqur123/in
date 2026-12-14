import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, KeyRound, ListPlus, Send, Sparkles, X } from 'lucide-react';
import type { ItemView } from '../data/adhdData';
import { aiProvider, runAgent, coachMessages, breakdownMessages, planMessages, openRouterToolSupport, type AgentAction, type AiContext, type AiProviderId, type ChatMsg } from '../lib/ai';
import { SPRING, EXIT } from './Motion';
import { useT } from '../lib/i18n';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-[12px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)]';
const field = 'w-full rounded-[14px] border-2 border-transparent bg-[var(--surface2)] px-4 py-3 text-sm font-medium outline-none transition-all placeholder:font-bold placeholder:text-[var(--ink3)] focus:border-[var(--accent)]/50 focus:bg-[var(--surface)]';

interface StuckItem { id: string; title: string; timeEstimateMin: number; energy: string }

export function PipAI({ open, onClose, provider: providerId, apiKey, model, onSaveKey, onSaveModel, ctx, todos, stuckItem, wakingHour, onTool }: {
  open: boolean;
  onClose: () => void;
  provider: AiProviderId;
  apiKey: string;
  model: string;
  onSaveKey: (key: string) => void;
  onSaveModel: (model: string) => void;
  ctx: AiContext;
  todos: ItemView[];
  stuckItem: StuckItem | null;
  wakingHour: number;
  onTool: (name: string, args: Record<string, unknown>) => Promise<string>;
}) {
  const [keyDraft, setKeyDraft] = useState('');
  const [history, setHistory] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acts, setActs] = useState<AgentAction[]>([]);
  const [toolWarn, setToolWarn] = useState<boolean | null>(null);
  const t = useT();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) { setKeyDraft(''); setError(null); setActs([]); setToolWarn(null); } }, [open]);

  useEffect(() => {
    if (!open || providerId !== 'openrouter' || !apiKey || !model) { setToolWarn(null); return; }
    let alive = true;
    void openRouterToolSupport(model).then(v => { if (alive) setToolWarn(v); });
    return () => { alive = false; };
  }, [open, providerId, apiKey, model]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [history, busy, acts]);

  const provider = aiProvider(providerId);
  const send = async (text: string, mode: 'coach' | 'plan' | 'breakdown' = 'coach') => {
    if (!apiKey || busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    setActs([]);
    const shown: ChatMsg[] = [...history, { role: 'user', content: text }];
    setHistory(shown);
    try {
      const msgs = mode === 'plan' ? planMessages(ctx, todos, wakingHour)
        : mode === 'breakdown' && stuckItem ? breakdownMessages(stuckItem)
        : coachMessages(ctx, history, text);
      const res = await runAgent(providerId, apiKey, model, msgs, onTool);
      setActs(res.actions);
      setHistory([...shown, { role: 'assistant', content: res.text || (res.actions.length ? t.aiDidSomething : t.aiOops) }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.aiOops);
      setHistory(shown);
    } finally {
      setBusy(false);
    }
  };

  const actLabels = (list: AgentAction[]): string[] => list.map(a => {
    const title = typeof a.args.title === 'string' ? a.args.title.slice(0, 32) : '';
    switch (a.name) {
      case 'add_goal': return t.aiActAdd(title || 'goal');
      case 'add_note': return t.aiActNote(typeof a.args.text === 'string' ? a.args.text.slice(0, 32) : 'note');
      case 'complete_goal': return t.aiActDone(title || 'goal');
      case 'start_focus': return title ? t.aiActFocus(title) : t.aiActFocusNext;
      case 'schedule_goals': return t.aiActSchedule(Array.isArray(a.args.entries) ? a.args.entries.length : 0);
      case 'add_steps': return t.aiActSteps(Array.isArray(a.args.steps) ? a.args.steps.length : 0, title || 'goal');
      case 'log_mood': return t.aiActMood;
      case 'delete_goal': return t.aiActDelete(title || 'goal');
      case 'shrink_goal': return t.aiActShrink(title || 'goal');
      case 'toggle_anchor': return t.aiActAnchor(title || 'anchor');
      case 'set_daily_goal': return t.aiActGoalSet(typeof a.args.count === 'number' ? a.args.count : 3);
      case 'get_progress': return t.aiActProgress;
      default: return a.name;
    }
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    void send(text);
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
                  <p className="text-[11px] font-bold text-[var(--ink3)]">{t.aiPowered(provider.label)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {provider.models.length > 0 && (
                  <select value={model} onChange={e => onSaveModel(e.target.value)} aria-label={t.arAiModel}
                    className="hidden rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink)] outline-none cursor-pointer sm:block">
                    {provider.models.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                )}
                <button type="button" onClick={onClose} aria-label={t.arClosePip} className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
            </div>

            {!apiKey ? (
              <div className="p-5 sm:p-6">
                <p className="text-[15px] font-bold leading-relaxed text-[var(--ink)]">{t.aiBring(provider.label)}</p>
                <p className="mt-2 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                  {t.aiPrivacy1(provider.label)} <a href={provider.keyUrl} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">{provider.keyLabel}</a>{t.aiPrivacy2}.
                </p>
                <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); if (keyDraft.trim()) onSaveKey(keyDraft.trim()); }}>
                  <input type="password" value={keyDraft} onChange={e => setKeyDraft(e.target.value)} placeholder={t.aiKeyPh} autoComplete="off" className={field} />
                  <button type="submit" disabled={!keyDraft.trim()} className={`${primary} shrink-0`}><KeyRound className="h-4 w-4" /> {t.save}</button>
                </form>
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  {history.length === 0 && (
                    <div className="space-y-3">
                      <p className="rounded-[14px] bg-[var(--surface2)] p-4 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                        {t.aiHello(ctx.name ? ` ${ctx.name}` : '')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={ghost} onClick={() => void send('Plan my day for me.', 'plan')}><CalendarClock className="h-3.5 w-3.5" /> {t.aiPlanDay}</button>
                        <button type="button" className={ghost} onClick={() => void send("I don't know what to do next. Pick for me and keep it tiny.")}>{t.aiWhatNext}</button>
                        {stuckItem && <button type="button" className={ghost} onClick={() => void send(`Break "${stuckItem.title}" into tiny steps.`, 'breakdown')}><ListPlus className="h-3.5 w-3.5" /> {t.aiBreakdown(stuckItem.title.slice(0, 24))}</button>}
                        <button type="button" className={ghost} onClick={() => void send('Cheer me on — today felt heavy.')}>{t.aiCheer}</button>
                      </div>
                    </div>
                  )}
                  {history.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <p className={`max-w-[85%] whitespace-pre-wrap rounded-[16px] px-4 py-2.5 text-[13px] font-medium leading-relaxed ${m.role === 'user' ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--surface2)] text-[var(--ink)]'}`}>{m.content}</p>
                    </div>
                  ))}
                  {acts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {actLabels(acts).map((label, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--green-soft,#E5F6EC)] px-3 py-1 text-[11px] font-bold text-[#1F7A4D]">
                          <Sparkles className="h-3 w-3" /> {label}
                        </span>
                      ))}
                    </div>
                  )}
                  {toolWarn === false && (
                    <p className="rounded-[14px] bg-[var(--yellow-soft,#FBF3D9)] p-3 text-[12px] font-bold leading-relaxed text-[var(--ink2)]">{t.aiToolWarn}</p>
                  )}
                  {!busy && !error && acts.length === 0 && history.length > 0 && history[history.length - 1].role === 'assistant' && (
                    <p className="text-center text-[11px] font-bold text-[var(--ink3)]">{t.aiNoAct}</p>
                  )}
                  {busy && <p className="text-[12px] font-bold text-[var(--ink3)]">{t.aiThinking}</p>}
                  {error && <p className="rounded-[14px] bg-[var(--red-soft,#FBEAEA)] p-3 text-[12px] font-bold text-[var(--red)]">{error}</p>}
                </div>
                <form onSubmit={submit} className="flex items-center gap-2 border-t border-[var(--line)] p-3">
                  <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={t.aiTellPh} maxLength={500} className={field} />
                  <button type="submit" disabled={!draft.trim() || busy} aria-label={t.arSend} className={`${primary} shrink-0 !px-3.5`}><Send className="h-4 w-4" /></button>
                </form>
                <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2">
                  <span className="text-[11px] font-bold text-[var(--ink3)]">{t.aiModel}: {model}</span>
                  <button type="button" onClick={() => onSaveKey('')} className="text-[11px] font-bold text-[var(--ink3)] hover:text-[var(--red)] cursor-pointer">{t.aiRemoveKey}</button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
