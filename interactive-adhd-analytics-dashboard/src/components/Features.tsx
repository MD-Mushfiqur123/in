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
import { useT, energyLabel } from '../lib/i18n';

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
  const t = useT();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.arTimeRightNow}>
      <span className="mr-1 text-[12px] text-[var(--ink3)]">{t.haveAbout}</span>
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
            <Clock className="h-3.5 w-3.5" /> {b.value === null ? t.anyF : b.value === 60 ? t.oneHour : `${b.value} ${t.minShort}`}
          </button>
        );
      })}
    </div>
  );
}

/* ============ 2. "I did a thing" — log a win that was never on the list ============ */
export function LogWinForm({ onLog, onCancel }: { onLog: (title: string) => void; onCancel: () => void }) {
  const tr = useT();
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const val = text.trim();
    if (!val) return;
    onLog(val);
    setText('');
  };
  return (
    <form onSubmit={submit} className="fade mt-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-3">
      <label htmlFor="log-win" className="text-[13px] font-medium text-[var(--ink)]">
        {tr.logWinQ}
      </label>
      <div className="mt-2 flex items-center gap-1.5 rounded-full bg-[var(--surface2)] p-1.5 pl-4">
        <input
          id="log-win"
          autoFocus
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={120}
          placeholder={tr.logWinPh}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[var(--ink3)]"
        />
        <button type="button" onClick={onCancel} aria-label={tr.arCancel} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
          <X className="h-4 w-4" />
        </button>
        <button
          type="submit"
          disabled={!text.trim()}
          className="shrink-0 inline-flex h-8 items-center gap-1 rounded-full bg-[var(--green)] px-3.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} /> {tr.countIt}
        </button>
      </div>
    </form>
  );
}

/* ============ 3. Welcome back after a few days away ============ */
export function WelcomeBack({ days, image, onPlan, onOneGoal, onDismiss }: {
  days: number; image: string; onPlan: () => void; onOneGoal: () => void; onDismiss: () => void;
}) {
  const tr = useT();
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} className="card overflow-hidden" aria-label={tr.arWelcomeBack}>
      <div className="grid sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="relative h-40 bg-[var(--sky)] sm:h-auto sm:min-h-[170px]">
          <img src={image} alt="Pip landing his plane and waving" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: 'center 45%' }} />
        </div>
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <p className="eyebrow">{tr.welcomeBackT}</p>
          <h2 className="text-[22px] leading-tight">{tr.wbTitle}</h2>
          <p className="text-[14px] leading-relaxed text-[var(--ink2)]">
            {tr.wbBody(days)}
          </p>
          <div className="flex flex-wrap gap-2">
            <motion.button type="button" whileTap={PRESS} onClick={onPlan} className={primaryBtn}>{tr.wbPlan}</motion.button>
            <motion.button type="button" whileTap={PRESS} onClick={onOneGoal} className={ghostBtn}>{tr.wbOne}</motion.button>
            <button type="button" onClick={onDismiss} className="h-10 px-2 text-[13px] font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">{tr.dismiss}</button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ============ 4. Why does this feel stuck? — procrastination coach ============ */
type Reason = { id: 'big' | 'unclear' | 'boring' | 'scary' | 'forget' | 'mine'; label: string; line: string };
const REASONS: Reason[] = [
  { id: 'big', label: 'rsBig', line: 'rlBig' },
  { id: 'unclear', label: 'rsUnclear', line: 'rlUnclear' },
  { id: 'boring', label: 'rsBoring', line: 'rlBoring' },
  { id: 'scary', label: 'rsScary', line: 'rlScary' },
  { id: 'forget', label: 'rsForget', line: 'rlForget' },
  { id: 'mine', label: 'rsMine', line: 'rlMine' },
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
  const tr = useT();
  const [reason, setReason] = useState<Reason | null>(null);
  const [stepText, setStepText] = useState('');

  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  return (
    <Sheet open onClose={onClose} label="Why does this feel stuck?" maxWidth="max-w-lg">
      <div className={pad}>
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow !text-[var(--accent)]"><LifeBuoy className="mr-1 inline h-3.5 w-3.5" /> {tr.unstick}</p>
          <button type="button" onClick={onClose} aria-label={tr.arClose} className={closeBtn}><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
          <img src={stuckArt} alt="Pip looking at a huge tangle of yarn" className="h-32 w-full rounded-[14px] object-cover sm:h-[120px]" style={{ objectPosition: 'center 50%' }} />
          <div className="min-w-0">
            <h2 className="text-[24px] leading-tight">{tr.stuckTitle}</h2>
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
                {L(r.label)}
              </motion.button>
            ))}
          </div>
        ) : (
          <motion.div key={reason.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4">
            <p className="text-[13px] font-semibold text-[var(--ink)]">{L(reason.label)}</p>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">{L(reason.line)}</p>

            {reason.id === 'big' && (
              <button type="button" onClick={() => { onShrink(item.id, suggestMicroStarters(item.title, item.domain)[0]); onClose(); }} className={`${primaryBtn} mt-4`}>
                {tr.shrink5}
              </button>
            )}
            {reason.id === 'unclear' && (
              <form className="mt-4 flex items-center gap-2 rounded-full bg-[var(--surface)] p-1.5 pl-4" onSubmit={e => { e.preventDefault(); const val = stepText.trim(); if (!val) return; onAddStep(item.id, val); onClose(); }}>
                <input autoFocus value={stepText} onChange={e => setStepText(e.target.value)} maxLength={160} placeholder={tr.firstStepPh} className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[var(--ink3)]" aria-label={tr.arFirstStep} />
                <button type="submit" disabled={!stepText.trim()} className="shrink-0 rounded-full bg-[var(--ink)] px-3.5 py-2 text-xs font-semibold text-[var(--bg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">{tr.addStepOne}</button>
              </form>
            )}
            {reason.id === 'boring' && (
              <button type="button" onClick={() => { onPairSound(item); onClose(); }} className={`${primaryBtn} mt-4`}>{tr.focusMusic}</button>
            )}
            {reason.id === 'scary' && (
              <button type="button" onClick={() => { onFocus(item); onClose(); }} className={`${primaryBtn} mt-4`}>{tr.ugly5}</button>
            )}
            {reason.id === 'forget' && (
              <button type="button" onClick={() => { onRemind(item.id, 60); onClose(); }} className={`${primaryBtn} mt-4`}>{tr.nudgeHour}</button>
            )}
            {reason.id === 'mine' && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => { onSomeday(item.id); onClose(); }} className={primaryBtn}>{tr.toSomeday}</button>
                <button type="button" onClick={() => { onDelete(item.id); onClose(); }} className={`${ghostBtn} text-[var(--red)]`}><Trash2 className="h-4 w-4" /> {tr.letItGo}</button>
              </div>
            )}
            <button type="button" onClick={() => setReason(null)} className="mt-4 block text-[13px] font-medium text-[var(--ink3)] underline-offset-4 hover:text-[var(--ink)] hover:underline cursor-pointer">
              {tr.chooseOther}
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
  const tr = useT();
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
          <p className="eyebrow !text-[var(--accent)]">{tr.wdStep(step)}</p>
          <button type="button" onClick={onClose} aria-label={tr.arClose} className={closeBtn}><X className="h-4 w-4" /></button>
        </div>

        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
            <img src={calendarArt} alt="Pip pinning notes on a calendar" className="mt-4 h-36 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 50%' }} />
            <h2 className="mt-4 text-[26px] leading-tight">{tr.wdTitle1}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">{tr.wdSub1}</p>
            {openTodos.length === 0 ? (
              <p className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4 text-[14px] font-medium text-[var(--ink2)]">{tr.wdEmpty}</p>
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
                        <span className="mono text-[11px] text-[var(--ink3)]">{t.timeEstimateMin}{tr.minShort} · {energyLabel(tr, t.energy)}</span>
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
              <span className="mono text-[12px] text-[var(--ink3)]">{tr.pickedOf(picked.length)}{picked.length ? tr.aboutDur(duration) : ''}</span>
              <button type="button" disabled={picked.length === 0} onClick={() => { onPick(chosen); setStep(2); }} className={primaryBtn}>
                {tr.setThree} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
            <img src={quietArt} alt="Pip resting in an armchair with headphones" className="mt-4 h-36 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 50%' }} />
            <h2 className="mt-4 text-[26px] leading-tight">{tr.wdTitle2}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink2)]">
              {tr.wdBody2(chosen.length, duration)}
            </p>
            <div className="mt-5 rounded-[14px] bg-[var(--surface2)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold">{tr.screensQ}</p>
                  <p className="mt-0.5 text-[12px] text-[var(--ink3)]">{tr.screensSub}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" aria-label={tr.arLessScreen} onClick={() => setScreens(s => Math.max(0, s - 15))} className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--ink2)] cursor-pointer hover:border-[var(--ink3)]"><Minus className="h-4 w-4" /></button>
                  <span className="mono w-12 text-center text-[15px] font-semibold">{screens}m</span>
                  <button type="button" aria-label={tr.arMoreScreen} onClick={() => setScreens(s => Math.min(300, s + 15))} className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)] cursor-pointer hover:opacity-85"><Plus className="h-4 w-4" /></button>
                </div>
              </div>
              <button type="button" onClick={() => onLogScreens(screens)} className="mt-3 text-[13px] font-medium text-[var(--accent-deep)] underline-offset-4 hover:underline cursor-pointer">{tr.saveCheckin}</button>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={onRelax} className={ghostBtn}>{tr.playSleep}</button>
              <button type="button" onClick={onClose} className={primaryBtn}>{tr.goodNight}</button>
            </div>
          </motion.div>
        )}
      </div>
    </Sheet>
  );
}
