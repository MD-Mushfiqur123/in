import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Clock, LifeBuoy, Minus, Plus, Trash2, X } from 'lucide-react';
import { suggestMicroStarters, type ItemView } from '../data/adhdData';
import stuckArt from '../assets/images/pip-stuck.webp';
import calendarArt from '../assets/images/pip-calendar.webp';
import quietArt from '../assets/images/pip-quiet.webp';
import { IconCircle } from './Pieces';
import { Sheet } from './Sheet';
import { PRESS } from './Motion';

const pad = 'p-6 sm:p-8';
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';
const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] active:scale-95';
const closeBtn =
  'w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer';

/* ============ 1. "I have about N minutes" time budget ============ */
const BUDGETS: Array<{ value: number | null; label: string }> = [
  { value: null, label: 'Any' },
  { value: 5, label: '5 min' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
];

export function TimeBudget({ value, onChange }: { value: number | null; onChange: (minutes: number | null) => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Time you have right now">
      <span className="mr-1 text-[12px] text-[var(--ink3)]">I have about</span>
      {BUDGETS.map(b => {
        const on = value === b.value;
        return (
          <button
            key={b.label}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(b.value)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium cursor-pointer transition-colors ${
              on ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--line-strong)] text-[var(--ink2)] hover:border-[var(--ink3)] hover:text-[var(--ink)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> {b.label}
          </button>
        );
      })}
    </div>
  );
}

/* ============ 2. "I did a thing" — log a win that was never on the list ============ */
export function LogWinForm({ onLog, onCancel }: { onLog: (title: string) => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    onLog(t);
    setText('');
  };
  return (
    <form onSubmit={submit} className="fade mt-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-3">
      <label htmlFor="log-win" className="text-[13px] font-medium text-[var(--ink)]">
        What did you get done?
      </label>
      <div className="mt-2 flex items-center gap-1.5 rounded-full bg-[var(--surface2)] p-1.5 pl-4">
        <input
          id="log-win"
          autoFocus
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={120}
          placeholder="Folded the laundry, called the bank…"
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[var(--ink3)]"
        />
        <button type="button" onClick={onCancel} aria-label="Cancel" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
          <X className="h-4 w-4" />
        </button>
        <button
          type="submit"
          disabled={!text.trim()}
          className="shrink-0 inline-flex h-8 items-center gap-1 rounded-full bg-[var(--green)] px-3.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} /> Count it
        </button>
      </div>
    </form>
  );
}

/* ============ 3. Welcome back after a few days away ============ */
export function WelcomeBack({ days, image, onPlan, onOneGoal, onDismiss }: {
  days: number; image: string; onPlan: () => void; onOneGoal: () => void; onDismiss: () => void;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} className="card overflow-hidden" aria-label="Welcome back">
      <div className="grid sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="relative h-40 bg-[var(--sky)] sm:h-auto sm:min-h-[170px]">
          <img src={image} alt="Pip landing his plane and waving" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: 'center 45%' }} />
        </div>
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <p className="eyebrow">Welcome back</p>
          <h2 className="text-[22px] leading-tight">Nothing broke while you were away.</h2>
          <p className="text-[14px] leading-relaxed text-[var(--ink2)]">
            It has been {days} days. Your goals are exactly where you left them and there is nothing to catch up on. Pick one small thing, or let Pip plan a gentle day.
          </p>
          <div className="flex flex-wrap gap-2">
            <motion.button type="button" whileTap={PRESS} onClick={onPlan} className={primaryBtn}>Plan a gentle day</motion.button>
            <motion.button type="button" whileTap={PRESS} onClick={onOneGoal} className={ghostBtn}>Just one small goal</motion.button>
            <button type="button" onClick={onDismiss} className="h-10 px-2 text-[13px] font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">Dismiss</button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ============ 4. Why does this feel stuck? — procrastination coach ============ */
type Reason = { id: 'big' | 'unclear' | 'boring' | 'scary' | 'forget' | 'mine'; label: string; line: string };
const REASONS: Reason[] = [
  { id: 'big', label: "It's too big", line: 'Big goals hide their first step. Shrink it to a five-minute start and give yourself permission to stop after.' },
  { id: 'unclear', label: "I don't know the first step", line: 'Name the very next physical move. Open what? Touch what? Write it down as step one.' },
  { id: 'boring', label: "It's boring", line: 'Pair it with sound. Focus mode has lo-fi, rain and a few other rooms to work in.' },
  { id: 'scary', label: "I'm scared I'll do it wrong", line: 'Do the ugly version for five minutes. Ugly first drafts count as progress.' },
  { id: 'forget', label: 'I keep forgetting', line: 'Let flow. nudge you in an hour with a soft chime.' },
  { id: 'mine', label: "I don't actually want this", line: 'Then it does not belong on today’s list. Move it to someday, or let it go. Both are allowed.' },
];

export function CoachModal({ item, onClose, onShrink, onAddStep, onPairSound, onFocus, onRemind, onSomeday, onDelete }: {
  item: ItemView; onClose: () => void;
  onShrink: (id: string, starter: string) => void;
  onAddStep: (id: string, text: string) => void;
  onPairSound: (item: ItemView) => void;
  onFocus: (item: ItemView) => void;
  onRemind: (id: string, minutes: number) => void;
  onSomeday: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [stepText, setStepText] = useState('');

  return (
    <Sheet open onClose={onClose} label="Why does this feel stuck?" maxWidth="max-w-lg">
      <div className={pad}>
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow !text-[var(--accent)]"><LifeBuoy className="mr-1 inline h-3.5 w-3.5" /> Unstick</p>
          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
          <img src={stuckArt} alt="Pip looking at a huge tangle of yarn" className="h-32 w-full rounded-[14px] object-cover sm:h-[120px]" style={{ objectPosition: 'center 50%' }} />
          <div className="min-w-0">
            <h2 className="text-[24px] leading-tight">Why does this feel stuck?</h2>
            <p className="mt-1 truncate text-[14px] text-[var(--ink2)]">“{item.title}”</p>
          </div>
        </div>

        {!reason ? (
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {REASONS.map(r => (
              <motion.button
                key={r.id}
                type="button"
                whileTap={PRESS}
                onClick={() => setReason(r)}
                className="rounded-[14px] border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left text-[14px] font-medium text-[var(--ink)] cursor-pointer transition-colors hover:border-[var(--ink3)] hover:bg-[var(--surface2)]"
              >
                {r.label}
              </motion.button>
            ))}
          </div>
        ) : (
          <motion.div key={reason.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4">
            <p className="text-[13px] font-semibold text-[var(--ink)]">{reason.label}</p>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">{reason.line}</p>

            {reason.id === 'big' && (
              <button type="button" onClick={() => { onShrink(item.id, suggestMicroStarters(item.title, item.domain)[0]); onClose(); }} className={`${primaryBtn} mt-4`}>
                Shrink to a 5-minute start
              </button>
            )}
            {reason.id === 'unclear' && (
              <form className="mt-4 flex items-center gap-2 rounded-full bg-[var(--surface)] p-1.5 pl-4" onSubmit={e => { e.preventDefault(); const t = stepText.trim(); if (!t) return; onAddStep(item.id, t); onClose(); }}>
                <input autoFocus value={stepText} onChange={e => setStepText(e.target.value)} maxLength={160} placeholder="Open the…" className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[var(--ink3)]" aria-label="First step" />
                <button type="submit" disabled={!stepText.trim()} className="shrink-0 rounded-full bg-[var(--ink)] px-3.5 py-2 text-xs font-semibold text-[var(--bg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">Add as step one</button>
              </form>
            )}
            {reason.id === 'boring' && (
              <button type="button" onClick={() => { onPairSound(item); onClose(); }} className={`${primaryBtn} mt-4`}>Open focus with music</button>
            )}
            {reason.id === 'scary' && (
              <button type="button" onClick={() => { onFocus(item); onClose(); }} className={`${primaryBtn} mt-4`}>Start a 5-minute ugly version</button>
            )}
            {reason.id === 'forget' && (
              <button type="button" onClick={() => { onRemind(item.id, 60); onClose(); }} className={`${primaryBtn} mt-4`}>Nudge me in an hour</button>
            )}
            {reason.id === 'mine' && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => { onSomeday(item.id); onClose(); }} className={primaryBtn}>Move to someday</button>
                <button type="button" onClick={() => { onDelete(item.id); onClose(); }} className={`${ghostBtn} text-[var(--red)]`}><Trash2 className="h-4 w-4" /> Let it go</button>
              </div>
            )}
            <button type="button" onClick={() => setReason(null)} className="mt-4 block text-[13px] font-medium text-[var(--ink3)] underline-offset-4 hover:text-[var(--ink)] hover:underline cursor-pointer">
              ← Choose a different reason
            </button>
          </motion.div>
        )}
      </div>
    </Sheet>
  );
}

/* ============ 5. Evening wind-down: set tomorrow's three ============ */
export function WindDownModal({ open, isDark, openTodos, lateScreens, onClose, onPick, onLogScreens, onRelax }: {
  open: boolean; isDark: boolean; openTodos: ItemView[]; lateScreens: number; onClose: () => void;
  onPick: (items: ItemView[]) => void;
  onLogScreens: (minutes: number) => void;
  onRelax: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [step, setStep] = useState<1 | 2>(1);
  const [screens, setScreens] = useState(lateScreens);

  useEffect(() => {
    if (open) {
      setPicked([]);
      setStep(1);
      setScreens(lateScreens);
    }
    // Only when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const chosen = openTodos.filter(t => picked.includes(t.id));
  const totalMin = chosen.reduce((sum, t) => sum + t.timeEstimateMin, 0);
  const duration = totalMin >= 60 ? `${Math.floor(totalMin / 60)}h${totalMin % 60 ? ` ${totalMin % 60}m` : ''}` : `${totalMin}m`;

  return (
    <Sheet open={open} onClose={onClose} label="Wind down and plan tomorrow" maxWidth="max-w-lg">
      <div className={pad}>
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow !text-[var(--accent)]">Wind down · step {step} of 2</p>
          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}><X className="h-4 w-4" /></button>
        </div>

        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
            <img src={calendarArt} alt="Pip pinning notes on a calendar" className="mt-4 h-36 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 50%' }} />
            <h2 className="mt-4 text-[26px] leading-tight">Pick tomorrow’s three tonight</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">Mornings are for doing, not deciding. Choose up to three open goals so tomorrow-you can just start.</p>
            {openTodos.length === 0 ? (
              <p className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4 text-[14px] font-medium text-[var(--ink2)]">No open goals right now. Tomorrow is a blank page.</p>
            ) : (
              <div className="mt-4 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {openTodos.slice(0, 14).map(t => {
                  const on = picked.includes(t.id);
                  const full = !on && picked.length >= 3;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={full}
                      aria-pressed={on}
                      onClick={() => setPicked(p => (on ? p.filter(x => x !== t.id) : [...p, t.id]))}
                      className={`flex w-full items-center gap-3 rounded-[14px] border px-3 py-2.5 text-left cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        on ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink3)]'
                      }`}
                    >
                      <IconCircle domain={t.domain} isDark={isDark} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{t.title}</span>
                        <span className="mono text-[11px] text-[var(--ink3)]">{t.timeEstimateMin}m · {t.energy}</span>
                      </span>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-[var(--accent)] bg-[var(--accent)] text-white' : 'border-[var(--line-strong)]'}`}>
                        {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="mono text-[12px] text-[var(--ink3)]">{picked.length} of 3 picked{picked.length ? ` · about ${duration}` : ''}</span>
              <button type="button" disabled={picked.length === 0} onClick={() => { onPick(chosen); setStep(2); }} className={primaryBtn}>
                Set tomorrow’s three <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
            <img src={quietArt} alt="Pip resting in an armchair with headphones" className="mt-4 h-36 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 50%' }} />
            <h2 className="mt-4 text-[26px] leading-tight">Tomorrow is set. That is enough.</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">
              {chosen.length} goal{chosen.length === 1 ? '' : 's'}, about {duration}. When you wake up they will be waiting under “Today’s three”.
            </p>
            <div className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold">Screen time after wind-down tonight</p>
                  <p className="mt-0.5 text-[12px] text-[var(--ink3)]">Optional. Helps flow. see how late screens line up with sleep.</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" aria-label="Less screen time" onClick={() => setScreens(s => Math.max(0, s - 15))} className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--ink2)] cursor-pointer hover:border-[var(--ink3)]"><Minus className="h-4 w-4" /></button>
                  <span className="mono w-12 text-center text-[15px] font-semibold">{screens}m</span>
                  <button type="button" aria-label="More screen time" onClick={() => setScreens(s => Math.min(300, s + 15))} className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)] cursor-pointer hover:opacity-85"><Plus className="h-4 w-4" /></button>
                </div>
              </div>
              <button type="button" onClick={() => onLogScreens(screens)} className="mt-3 text-[13px] font-medium text-[var(--accent-deep)] underline-offset-4 hover:underline cursor-pointer">Save to today’s check-in</button>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={onRelax} className={ghostBtn}>Play something for sleep</button>
              <button type="button" onClick={onClose} className={primaryBtn}>Good night</button>
            </div>
          </motion.div>
        )}
      </div>
    </Sheet>
  );
}
