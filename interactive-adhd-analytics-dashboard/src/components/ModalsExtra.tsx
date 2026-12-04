import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen, Check, Coffee, Command, Flame, Inbox, Moon, Play, Plus, Search,
  Settings, Sparkles, Sun, Trash2, Wind, X,
} from 'lucide-react';
import { ItemView, Plan, WeeklyReview, DAY, startOfDay } from '../data/adhdData';
import { playBreathe, playWin } from '../lib/sound';
import { SPRING } from './Motion';
import { Sheet } from './Sheet';
import { IconCircle } from './Pieces';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] active:scale-95';
const field = 'w-full rounded-[14px] border-2 border-transparent bg-[var(--surface2)] px-4 py-3 text-sm font-medium outline-none transition-all placeholder:font-bold placeholder:text-[var(--ink3)] focus:border-[var(--accent)]/50 focus:bg-[var(--surface)]';

/* ---------------- 1. Animated Breathing Reset Modal ---------------- */
type BreathPattern = 'box' | 'calm';
interface Phase { label: string; sec: number; scale: number; tone?: 'in' | 'out' }
const PATTERNS: Record<BreathPattern, { name: string; sub: string; phases: Phase[] }> = {
  box: {
    name: 'Box 4 · 4 · 4',
    sub: 'Steady focus reset',
    phases: [
      { label: 'Breathe in gently', sec: 4, scale: 1.38, tone: 'in' },
      { label: 'Hold softly', sec: 4, scale: 1.38 },
      { label: 'Let it all out', sec: 4, scale: 0.85, tone: 'out' },
      { label: 'Rest empty', sec: 4, scale: 0.85 },
    ],
  },
  calm: {
    name: 'Calm 4 · 7 · 8',
    sub: 'Melt overwhelm fast',
    phases: [
      { label: 'Inhale through nose', sec: 4, scale: 1.4, tone: 'in' },
      { label: 'Hold and soften shoulders', sec: 7, scale: 1.4 },
      { label: 'Long slow exhale', sec: 8, scale: 0.82, tone: 'out' },
    ],
  },
};

export function BreatheModal({ open, sound, onClose, onComplete }: {
  open: boolean; sound: boolean; onClose: () => void; onComplete: () => void;
}) {
  const [pattern, setPattern] = useState<BreathPattern>('box');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);
  const [cycles, setCycles] = useState(0);

  const spec = PATTERNS[pattern];
  const cur = spec.phases[phaseIdx % spec.phases.length];

  useEffect(() => {
    if (!open) { setRunning(false); setPhaseIdx(0); setCycles(0); setSecLeft(PATTERNS[pattern].phases[0].sec); }
  }, [open, pattern]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  useEffect(() => {
    if (!running || !open) return;
    const t = setInterval(() => {
      setSecLeft(s => {
        if (s > 1) return s - 1;
        setPhaseIdx(idx => {
          const next = (idx + 1) % spec.phases.length;
          if (next === 0) setCycles(c => c + 1);
          const nextPhase = spec.phases[next];
          if (sound && nextPhase.tone) playBreathe(nextPhase.tone);
          return next;
        });
        return spec.phases[(phaseIdx + 1) % spec.phases.length].sec;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, open, spec, phaseIdx, sound]);

  const finish = () => {
    setRunning(false);
    if (cycles >= 1) onComplete();
    onClose();
  };

  return (
    <Sheet open={open} onClose={finish} label="Breathing reset" maxWidth="max-w-md">
          <div className="p-6 sm:p-8 text-center">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--green)]">
                <Wind className="w-4 h-4" /> Nervous-system reset
              </span>
              <button type="button" onClick={finish} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex justify-center gap-2">
              {(['box', 'calm'] as BreathPattern[]).map(k => (
                <button key={k} type="button"
                  onClick={() => { setPattern(k); setRunning(false); setPhaseIdx(0); setSecLeft(PATTERNS[k].phases[0].sec); }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${pattern === k ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--surface2)] text-[var(--ink2)]'}`}>
                  {PATTERNS[k].name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs font-bold text-[var(--ink3)]">{spec.sub}</p>

            {/* Layered breathing orb */}
            <div className="relative mx-auto my-8 flex h-[196px] w-[196px] items-center justify-center">
              <motion.div
                animate={{ scale: running ? cur.scale * 1.15 : 1, opacity: running ? 0.25 : 0.14 }}
                transition={{ duration: running ? cur.sec : 0.6, ease: 'easeInOut' }}
                className="absolute h-36 w-36 rounded-full bg-[var(--sky)] blur-md"
              />
              <motion.div
                animate={{ scale: running ? cur.scale : 1 }}
                transition={{ duration: running ? cur.sec : 0.6, ease: 'easeInOut' }}
                className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[var(--sky)] text-white"
              >
                <span className="mono text-[34px] font-semibold leading-none">{running ? secLeft : '●'}</span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest opacity-90">
                  {running ? `cycle ${cycles + 1}` : 'ready'}
                </span>
              </motion.div>
            </div>

            <AnimatePresence mode="wait">
              <motion.p
                key={running ? cur.label : 'idle'}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="text-[20px] font-semibold text-[var(--ink)] min-h-[28px]"
              >
                {running ? cur.label : 'Drop your shoulders & unclench your jaw'}
              </motion.p>
            </AnimatePresence>

            <div className="mt-6 flex items-center justify-center gap-2.5">
              <button type="button" onClick={() => {
                if (!running && sound) playBreathe('in');
                setRunning(r => !r);
              }} className={primary}>
                {running ? 'Pause' : 'Start breathing'}
              </button>
              {cycles >= 1 && (
                <button type="button" onClick={finish} className={ghost}>
                  <Check className="w-4 h-4 text-[var(--green)]" /> Feel better (+12 XP)
                </button>
              )}
            </div>
          </div>
        </Sheet>
  );
}

/* ---------------- 2. Guided Weekly Review Ritual (saved to IndexedDB) ---------------- */
export function WeeklyReviewModal({
  open, winsThisWeek, focusMinThisWeek, streak, looseEnds, sound,
  onPlan, onDelete, onSaveReview, onClose,
}: {
  open: boolean; winsThisWeek: number; focusMinThisWeek: number; streak: number;
  looseEnds: ItemView[]; sound: boolean;
  onPlan: (id: string, plan: Plan) => void;
  onDelete: (id: string) => void;
  onSaveReview: (r: Omit<WeeklyReview, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [wentWell, setWentWell] = useState('');
  const [drained, setDrained] = useState('');
  const [nextFocus, setNextFocus] = useState('');

  useEffect(() => {
    if (open) { setStep(0); setWentWell(''); setDrained(''); setNextFocus(''); }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  const submit = () => {
    onSaveReview({
      weekStart: startOfDay(Date.now() - 6 * DAY),
      wentWell: wentWell.trim() || 'Showed up and kept going.',
      drained: drained.trim(),
      nextFocus: nextFocus.trim(),
      winsCount: winsThisWeek,
      focusMinutes: focusMinThisWeek,
    });
    if (sound) playWin();
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} label="Weekly review" maxWidth="max-w-xl">
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Weekly review · step {step + 1}/3</span>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 0 && (
              <div className="fade mt-5">
                <h2 className="text-[26px] font-semibold leading-tight tracking-tight">Look what you actually did this week</h2>
                <p className="mt-1.5 text-sm font-bold text-[var(--ink2)]">ADHD brains forget wins fast. Pause and let these numbers sink in.</p>
                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-[14px] bg-[var(--green-soft)] p-4 text-center">
                    <p className="mono text-[30px] font-semibold leading-none text-[var(--green)]">{winsThisWeek}</p>
                    <p className="mt-1 text-xs font-medium text-[var(--ink2)]">Wins logged</p>
                  </div>
                  <div className="rounded-[14px] bg-[var(--blue-soft)] p-4 text-center">
                    <p className="mono text-[30px] font-semibold leading-none text-[var(--blue)]">{Math.round((focusMinThisWeek / 60) * 10) / 10}h</p>
                    <p className="mt-1 text-xs font-medium text-[var(--ink2)]">Focus time</p>
                  </div>
                  <div className="rounded-[14px] bg-[var(--accent-soft)] p-4 text-center">
                    <p className="mono text-[30px] font-semibold leading-none text-[var(--accent)]">{streak}d</p>
                    <p className="mt-1 text-xs font-medium text-[var(--ink2)]">Current streak</p>
                  </div>
                </div>
                <button type="button" onClick={() => setStep(1)} className={`${primary} mt-6 w-full`}>Next: sweep loose ends →</button>
              </div>
            )}

            {step === 1 && (
              <div className="fade mt-5">
                <h2 className="text-[28px] leading-[1.05]">Sweep overdue &amp; stale goals</h2>
                <p className="mt-1.5 text-sm font-bold text-[var(--ink2)]">Zero guilt. Decide in 2 seconds: tomorrow, someday, or let it go.</p>
                {looseEnds.length === 0 ? (
                  <div className="mt-5 rounded-[14px] bg-[var(--green-soft)] p-5 text-center">
                    <p className="text-base font-semibold text-[var(--green)]">Nothing lingering! Clean runway ahead.</p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2 max-h-[280px] overflow-y-auto pr-1">
                    {looseEnds.slice(0, 8).map(item => (
                      <div key={item.id} className="rounded-[14px] bg-[var(--surface2)] p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.title}</p>
                          <p className="mono text-[11px] font-bold text-[var(--ink3)]">{item.dueLabel ?? item.createdAtLabel} · {item.timeEstimateMin}m</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5 shrink-0">
                          <button type="button" onClick={() => onPlan(item.id, 'tomorrow')} className="rounded-full bg-[var(--surface)] border border-[var(--line)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)] cursor-pointer">Tomorrow</button>
                          <button type="button" onClick={() => onPlan(item.id, 'someday')} className="rounded-full bg-[var(--surface)] border border-[var(--line)] px-3 py-1.5 text-xs font-medium hover:border-[var(--ink3)] cursor-pointer">Someday</button>
                          <button type="button" onClick={() => onDelete(item.id)} aria-label="Let go" className="rounded-full bg-[var(--red-soft)] text-[var(--red)] px-2.5 py-1.5 text-xs font-semibold cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-6 flex gap-2">
                  <button type="button" onClick={() => setStep(0)} className={ghost}>Back</button>
                  <button type="button" onClick={() => setStep(2)} className={`${primary} flex-1`}>Next: quick reflection →</button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="fade mt-5 space-y-4">
                <h2 className="text-[28px] leading-[1.05]">Three short prompts</h2>
                <label className="block">
                  <span className="text-xs font-semibold text-[var(--ink2)]">What felt good or worked well?</span>
                  <textarea rows={2} value={wentWell} onChange={e => setWentWell(e.target.value)} placeholder="e.g. Mornings with brown noise helped me start faster" className={`${field} mt-1.5 resize-none`} />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[var(--ink2)]">What drained your spoons? (optional)</span>
                  <textarea rows={2} value={drained} onChange={e => setDrained(e.target.value)} placeholder="e.g. Putting 8 tasks on Tuesday" className={`${field} mt-1.5 resize-none`} />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[var(--ink2)]">One gentle priority for next week</span>
                  <input value={nextFocus} onChange={e => setNextFocus(e.target.value)} placeholder="e.g. Finish the brief in tiny 15m chunks" className={`${field} mt-1.5`} />
                </label>
                <div className="pt-2 flex gap-2">
                  <button type="button" onClick={() => setStep(1)} className={ghost}>Back</button>
                  <button type="button" onClick={submit} className={`${primary} flex-1`}>
                    <Sparkles className="w-4 h-4" /> Save weekly review (+40 XP)
                  </button>
                </div>
              </div>
            )}
          </div>
        </Sheet>
  );
}

/* ---------------- 3. Command Palette (Ctrl/Cmd + K) ---------------- */
export function CommandPalette({
  open, items, isDark, restToday, inboxCount,
  onClose, onFocusItem, onNewGoal, onTriage, onBreathe, onReview, onToggleRest, onToggleDark, onSettings, extra = [],
}: {
  open: boolean; items: ItemView[]; isDark: boolean; restToday: boolean; inboxCount: number;
  onClose: () => void; onFocusItem: (item: ItemView) => void;
  onNewGoal: () => void; onTriage: () => void; onBreathe: () => void; onReview: () => void;
  onToggleRest: () => void; onToggleDark: () => void; onSettings: () => void;
  extra?: Array<{ id: string; label: string; hint: string; run: () => void }>;
}) {
  const [q, setQ] = useState('');
  useEffect(() => { if (open) setQ(''); }, [open]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  const actions = useMemo(() => [
    { id: 'new', label: 'Add a new goal or note', hint: 'N', icon: Plus, run: () => { onClose(); onNewGoal(); } },
    { id: 'breathe', label: 'Take a 1-minute breathing reset', hint: 'Calm', icon: Wind, run: () => { onClose(); onBreathe(); } },
    { id: 'review', label: 'Open Weekly Review ritual', hint: '+40 XP', icon: BookOpen, run: () => { onClose(); onReview(); } },
    { id: 'triage', label: `Triage note inbox (${inboxCount} waiting)`, hint: 'Inbox', icon: Inbox, run: () => { onClose(); onTriage(); } },
    { id: 'rest', label: restToday ? 'End rest day' : 'Take a guilt-free rest day', hint: 'Streak safe', icon: Coffee, run: () => { onClose(); onToggleRest(); } },
    { id: 'theme', label: isDark ? 'Switch to light mode' : 'Switch to dark mode', hint: 'T', icon: isDark ? Sun : Moon, run: () => { onClose(); onToggleDark(); } },
    { id: 'settings', label: 'Open settings & backups', hint: 'Local DB', icon: Settings, run: () => { onClose(); onSettings(); } },
    ...extra.map(x => ({ id: x.id, label: x.label, hint: x.hint, icon: Sparkles, run: () => { onClose(); x.run(); } })),
  ], [inboxCount, restToday, isDark, onClose, onNewGoal, onBreathe, onReview, onTriage, onToggleRest, onToggleDark, onSettings, extra]);

  const low = q.trim().toLowerCase();
  const filteredActions = low ? actions.filter(a => a.label.toLowerCase().includes(low)) : actions;
  const matchedItems = useMemo(() => {
    if (!low) return items.filter(i => i.type === 'todo' && i.status !== 'Completed').slice(0, 4);
    return items.filter(i => `${i.title} ${i.snippet} ${i.domain} ${(i.tags ?? []).join(' ')}`.toLowerCase().includes(low)).slice(0, 6);
  }, [items, low]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-sm px-4 pt-[10vh]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={SPRING}
            className="w-full max-w-lg overflow-hidden rounded-[20px] sheet"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
              <Search className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <input
                autoFocus
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Jump to a goal, note, or quick action…"
                className="flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:font-bold placeholder:text-[var(--ink3)]"
              />
              <span className="mono hidden sm:inline-flex items-center gap-1 rounded-md bg-[var(--surface2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink3)]">ESC</span>
            </div>

            <div className="max-h-[62vh] overflow-y-auto p-3 space-y-3">
              {filteredActions.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 eyebrow">Quick actions</p>
                  <div className="space-y-1">
                    {filteredActions.map(a => {
                      const Icon = a.icon;
                      return (
                        <button key={a.id} type="button" onClick={a.run}
                          className="w-full flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-left hover:bg-[var(--surface2)] cursor-pointer transition-colors">
                          <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="flex-1 text-sm font-medium">{a.label}</span>
                          <span className="mono rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink3)]">{a.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchedItems.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 eyebrow">
                    {low ? 'Matching goals & notes' : 'Jump into focus'}
                  </p>
                  <div className="space-y-1">
                    {matchedItems.map(it => (
                      <button key={it.id} type="button" onClick={() => { onClose(); onFocusItem(it); }}
                        className="w-full flex items-center gap-3 rounded-[14px] px-3 py-2 text-left hover:bg-[var(--surface2)] cursor-pointer transition-colors">
                        <IconCircle domain={it.domain} isDark={isDark} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{it.title}</p>
                          <p className="mono text-[11px] font-bold text-[var(--ink3)]">{it.domain} · {it.timeEstimateMin}m</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] text-white px-2.5 py-1 text-[11px] font-semibold">
                          <Play className="w-3 h-3 fill-current" /> Focus
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredActions.length === 0 && matchedItems.length === 0 && (
                <div className="py-10 text-center">
                  <Flame className="w-6 h-6 mx-auto text-[var(--ink3)]" />
                  <p className="mt-2 text-sm font-medium text-[var(--ink2)]">No matches for “{q}”.</p>
                </div>
              )}
            </div>

            <div className="border-t border-[var(--line)] bg-[var(--surface2)]/60 px-4 py-2.5 flex items-center justify-between text-[11px] font-bold text-[var(--ink3)]">
              <span className="inline-flex items-center gap-1"><Command className="w-3 h-3" />K anytime</span>
              <span>Everything is local &amp; instant</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Shortcuts guide (?) ---------------- */
const SHORTCUTS: Array<[string, string]> = [
  ['⌘ / Ctrl + K', 'Command palette'],
  ['N', 'New capture'],
  ['/', 'Search your list'],
  ['F', 'Focus mode on the next goal'],
  ['B', 'Breathe'],
  ['D', 'Brain-dump sprint'],
  ['S', 'Spin the wheel'],
  ['W', 'Body double'],
  ['T', 'Toggle dark mode'],
  ['1 – 4', 'Date range'],
  ['Esc', 'Close whatever is open'],
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-sm px-4 pt-[12vh]" onClick={onClose}>
          <motion.div initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={SPRING} className="w-full max-w-md overflow-hidden rounded-[20px] sheet" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <p className="eyebrow !text-[var(--accent)]">Keyboard shortcuts</p>
              <button type="button" onClick={onClose} aria-label="Close shortcuts" className="w-8 h-8 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <ul className="max-h-[52vh] overflow-y-auto p-3">
              {SHORTCUTS.map(([key, what]) => (
                <li key={key} className="flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 hover:bg-[var(--surface2)]">
                  <span className="text-sm font-medium text-[var(--ink)]">{what}</span>
                  <span className="mono rounded-md bg-[var(--surface2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink2)]">{key}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-[var(--line)] bg-[var(--surface2)]/60 px-5 py-2.5 text-[11px] font-bold text-[var(--ink3)]">Press ? anywhere to see this again.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Milestone journal prompt ---------------- */
export function MilestoneJournalModal({ days, onClose, onSave }: { days: number; onClose: () => void; onSave: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <Sheet open onClose={onClose} label="Milestone journal" maxWidth="max-w-lg">
      <div className="p-6 sm:p-8">
        <p className="eyebrow !text-[var(--accent)]">Milestone journal</p>
        <h3 className="mt-1.5 text-[22px] font-semibold tracking-tight">{days} days in a row. How does it feel?</h3>
        <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
          One honest line, saved to your notes. Future-you will want to read it on a hard day.
        </p>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} maxLength={400} autoFocus
          placeholder="Today I am proud that…" className={`${field} mt-4 resize-none`} />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghost}>Maybe later</button>
          <button type="button" onClick={() => { onSave(text.trim() || `${days} days in a row.`); onClose(); }} className={primary}>
            <Check className="w-4 h-4" strokeWidth={3} /> Save it
          </button>
        </div>
      </div>
    </Sheet>
  );
}
