import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Copy, Download, FileSpreadsheet, Inbox, Monitor, Moon, Sparkles, Sun, Trash2, Upload, Wrench, X, Calendar, } from 'lucide-react';
import { ANCHOR_COLORS, DOMAINS, ENERGIES, type DomainSegment, type EnergyLevel, type ItemView, type Plan, type Settings } from '../data/adhdData';
import { EnergyDots, IconCircle } from './Pieces';
import { VIBE_LABELS } from '../lib/quotes';
import { SPRING, EXIT } from './Motion';
import { Sheet } from './Sheet';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] active:scale-95';
const kicker = 'eyebrow !text-[var(--accent)]';
const field = 'w-full rounded-[14px] border-2 border-transparent bg-[var(--surface2)] px-4 py-3 text-[15px] font-medium outline-none transition-all placeholder:font-bold placeholder:text-[var(--ink3)] focus:border-[var(--accent)]/50 focus:bg-[var(--surface)]';
const selectCls = 'rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-medium outline-none cursor-pointer';

/* ---------------- Onboarding: asks instead of assuming ---------------- */
export interface OnboardResult { name: string; dailyGoal: number; firstGoals: string[]; anchors: string[]; example: boolean }

const PRESETS = ['Take meds', 'Drink water', 'Move for 10 minutes', 'Read 5 pages', 'Tidy one thing'];
const GOALS: Array<[number, string]> = [[1, 'Gentle'], [3, 'Steady'], [5, 'Ambitious']];

export function Onboarding({ image, onFinish, captureImage, wellbeingImage }: { image: string; onFinish: (r: OnboardResult) => void; captureImage?: string; wellbeingImage?: string }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(3);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const goals = text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8);
  const toggle = (p: string) => setPicked(cur => (cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p]));

  return (
    <div className="fade fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)]">
      <div className="grain" aria-hidden />
      <div className="mx-auto flex min-h-full max-w-[1080px] items-center px-4 py-6 sm:px-8">
        <div className="grid w-full gap-6 md:grid-cols-[0.95fr_1.05fr] md:gap-10">
          {/* Illustration bleeds off the left edge of its panel; text sits on calm sky */}
          <div className="relative hidden min-h-[560px] overflow-hidden rounded-[20px] bg-[var(--sky)] md:block">
            <img src={image} alt="" className="bob absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '82% 45%' }} />
            <div className="absolute inset-0 bg-[var(--sky)]/35" />
            <div className="absolute left-7 top-7 right-7">
              <p className="eyebrow !text-[#0F2440]/70">Local-first · nothing leaves this device</p>
              <h2 className="mt-4 max-w-[12ch] text-[clamp(30px,3.4vw,44px)] leading-[1.02] text-[#0F2440]">Notes and goals for a brain that hops around.</h2>
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-6 sm:p-9">
            <div className="flex items-center justify-between">
              <span className="display text-[24px] tracking-tight">flow<span className="text-[var(--accent)]">.</span></span>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map(i => (
                  <span key={i} className={`h-2 w-6 rounded-full transition-colors ${i <= step ? 'bg-[var(--accent)]' : 'bg-[var(--surface3)]'}`} />
                ))}
              </div>
            </div>

            <div key={`step-${step}`}>
              {step === 0 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>Welcome</p>
                  <h1 className="mt-2 text-[36px] leading-[1.02]">Hey, I'm Pip.</h1>
                  <p className="mt-3 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">
                    I keep your notes and goals in one calm place, and I never lose them. Everything you add stays on this device.
                  </p>
                  <label className="mt-6 block text-[13px] font-medium" htmlFor="ob-name">What should we call you?</label>
                  <input id="ob-name" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') setStep(1); }}
                    placeholder="Your name or nickname" autoComplete="name" maxLength={30} className={`${field} mt-2`} />
                  <button type="button" onClick={() => setStep(1)} className={`${primary} mt-6 w-full`}>Continue</button>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>Step 1 of 3</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">What makes a good day?</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">Pick a small number of wins. You can always do more. The goal stays small.</p>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    {GOALS.map(([n, tag]) => (
                      <button key={n} type="button" onClick={() => setGoal(n)}
                        className={`rounded-[14px] border-2 p-3 text-center cursor-pointer transition-all ${goal === n ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink3)]'}`}>
                        <span className="mono block text-[26px] font-semibold leading-none">{n}</span>
                        <span className="mt-1 block text-xs font-medium text-[var(--ink2)]">win{n === 1 ? '' : 's'} · {tag}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-6 flex gap-2">
                    <button type="button" onClick={() => setStep(0)} className={ghost}>Back</button>
                    <button type="button" onClick={() => setStep(2)} className={`${primary} flex-1`}>Continue</button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>Step 2 of 3</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">What's on your mind?</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">Type anything you need to do, one per line. Three is plenty for today. You can also skip and add things later.</p>
                  {captureImage && <img src={captureImage} alt="" className="mt-4 h-24 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 46%' }} />}
                  <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder={"Reply to Priya's email"} rows={5} className={`${field} mt-4 resize-none`} />
                  <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">
                    {goals.length === 0 ? 'Nothing yet. That is fine.' : `${goals.length} goal${goals.length === 1 ? '' : 's'} for today's list`}
                  </p>
                  <div className="mt-5 flex gap-2">
                    <button type="button" onClick={() => setStep(1)} className={ghost}>Back</button>
                    <button type="button" onClick={() => setStep(3)} className={`${primary} flex-1`}>
                      {goals.length === 0 ? 'Skip for now' : goals.length === 1 ? 'Add 1 goal' : `Add ${goals.length} goals`}
                    </button>
                  </div>
                  <button type="button" onClick={() => onFinish({ name, dailyGoal: goal, firstGoals: [], anchors: [], example: true })}
                    className="mt-4 w-full rounded-[14px] bg-[var(--surface2)] px-4 py-3 text-left text-[13px] font-bold leading-relaxed text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer transition-colors">
                    <span className="font-semibold text-[var(--ink)]">Just looking?</span> Show an example week first. It is labelled as an example, and you can remove it any time from Settings.
                  </button>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>Step 3 of 3</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">Any tiny daily anchors?</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">Anchors are one-minute routines, like meds or water. Tick the ones you want, or skip.</p>
                  {wellbeingImage && <img src={wellbeingImage} alt="" className="mt-4 h-24 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 49%' }} />}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {PRESETS.map((p, i) => {
                      const on = picked.includes(p);
                      return (
                        <button key={p} type="button" onClick={() => toggle(p)}
                          className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-medium cursor-pointer transition-all ${on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink2)] hover:border-[var(--ink3)]'}`}>
                          <span className="w-3 h-3 rounded-full" style={{ background: ANCHOR_COLORS[i % ANCHOR_COLORS.length] }} />
                          {p}
                          {on && <Check className="w-4 h-4 text-[var(--accent)]" strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex gap-2">
                    <button type="button" onClick={() => setStep(2)} className={ghost}>Back</button>
                    <button type="button" onClick={() => onFinish({ name, dailyGoal: goal, firstGoals: goals, anchors: picked, example: false })} className={`${primary} flex-1`}>
                      {picked.length === 0 ? 'Finish' : `Add ${picked.length} anchor${picked.length === 1 ? '' : 's'} and finish`}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Inbox triage: one note, three buttons ---------------- */
export function TriageModal({ notes, onConvert, onFile, onDelete, onRename, onClose }: {
  notes: ItemView[];
  onConvert: (id: string, p: { domain: DomainSegment; energy: EnergyLevel; timeEstimateMin: number; plan: Plan }) => void;
  onFile: (id: string) => void; onDelete: (id: string) => void; onRename: (id: string, title: string) => void; onClose: () => void;
}) {
  const [done, setDone] = useState(0);
  const [domain, setDomain] = useState<DomainSegment>('Quick Capture');
  const [energy, setEnergy] = useState<EnergyLevel>('Low Spoon');
  const [mins, setMins] = useState(10);
  const [plan, setPlan] = useState<Plan>('today');
  const cur = notes[0];
  const act = (fn: () => void) => { fn(); setDone(d => d + 1); };

  return (
    <Sheet open onClose={onClose} label="Inbox triage" maxWidth="max-w-xl">
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className={kicker}>Inbox triage</p>
            <p className="mono mt-1 text-sm font-bold text-[var(--ink2)]">{notes.length === 0 ? 'All clear' : `${notes.length} left${done ? ` · ${done} sorted` : ''}`}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!cur ? (
          <div className="mt-6 text-center">
            <span className="mx-auto flex w-16 h-16 items-center justify-center rounded-full bg-[var(--green-soft)] text-[var(--green)] check-pop">
              <Check className="w-8 h-8" strokeWidth={3.5} />
            </span>
            <h3 className="mt-4 text-[24px] font-semibold tracking-tight">Inbox zero.</h3>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">Every thought is either a goal now, kept as a note, or let go.</p>
            <button type="button" onClick={onClose} className={`${primary} mt-6`}>Done</button>
          </div>
        ) : (
          <motion.div key={cur.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="mt-5">
            <div className="flex items-start gap-3 rounded-[14px] bg-[var(--surface2)] p-4">
              <IconCircle domain={cur.domain} />
              <div className="min-w-0 flex-1">
                <input key={cur.id} defaultValue={cur.title} aria-label="Note title" maxLength={160}
                  onBlur={e => { const v = e.target.value.trim(); if (v && v !== cur.title) onRename(cur.id, v); }}
                  onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                  className="w-full rounded-[10px] border-2 border-transparent bg-[var(--surface)] px-3 py-2 text-[15px] font-medium outline-none transition-all focus:border-[var(--accent)]/50" />
                <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">Captured {cur.createdAtLabel}</p>
                {Date.now() - cur.createdAt > 86_400_000 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E9A800]/15 px-2.5 py-1 text-[11px] font-semibold text-[#B98A00]">
                    <Clock className="h-3 w-3" /> Sitting here over a day — keep it or let it go?
                  </p>
                )}
              </div>
            </div>

            <p className="mt-5 text-[13px] font-medium">If it becomes a goal:</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select value={domain} onChange={e => setDomain(e.target.value as DomainSegment)} className={selectCls} aria-label="Area">
                {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={energy} onChange={e => setEnergy(e.target.value as EnergyLevel)} className={selectCls} aria-label="Energy">
                {ENERGIES.map(en => <option key={en} value={en}>{en}</option>)}
              </select>
              <select value={mins} onChange={e => setMins(Number(e.target.value))} className={`${selectCls} mono`} aria-label="Minutes">
                {[5, 10, 15, 25, 45].map(m => <option key={m} value={m}>{m} min</option>)}
              </select>
              <div className="flex rounded-full bg-[var(--surface2)] p-1">
                {(['today', 'tomorrow', 'someday'] as Plan[]).map(p => (
                  <button key={p} type="button" onClick={() => setPlan(p)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer transition-all ${plan === p ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--ink2)]'}`}>
                    {p}
                  </button>
                ))}
              </div>
              <span className="ml-auto"><EnergyDots energy={energy} /></span>
            </div>

            <div className="mt-6 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr]">
              <button type="button" onClick={() => act(() => onConvert(cur.id, { domain, energy, timeEstimateMin: mins, plan }))} className={primary}>
                <Check className="w-4 h-4" strokeWidth={3} /> Make it a goal
              </button>
              <button type="button" onClick={() => act(() => onFile(cur.id))} className={ghost}>Keep as note</button>
              <button type="button" onClick={() => act(() => onDelete(cur.id))} className={`${ghost} text-[var(--red)]`}>
                <Trash2 className="w-4 h-4" /> Let it go
              </button>
            </div>
            <p className="mt-4 text-center text-xs font-bold text-[var(--ink3)]">Decide once. You can undo a delete from the message at the bottom.</p>
          </motion.div>
        )}
      </div>
    </Sheet>
  );
}

/* ---------------- Settings drawer ---------------- */
export interface DataStats {
  items: number; events: number; anchors: number; reviews: number;
  backend: 'indexeddb' | 'localstorage' | 'memory'; error: string | null; example: boolean;
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${on ? 'bg-[var(--accent)]' : 'bg-[var(--surface3)]'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-[var(--line)] pt-5 mt-5">
      <p className="eyebrow">{title}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

const BACKEND_LABEL = { indexeddb: 'IndexedDB database', localstorage: 'browser storage', memory: 'this tab only, saving is blocked' } as const;

export function SettingsDrawer({ open, onClose, settings, onUpdate, stats, onExport, onImport, onRemoveExample, onWipe, onExportIcs, upcomingCount, onExportCsv, doctor, onFixData, backupLog, buddy }: {
  open: boolean; onClose: () => void; settings: Settings; onUpdate: (patch: Partial<Settings>) => void; stats: DataStats;
  onExport: () => void; onImport: (file: File) => void; onRemoveExample: () => void; onWipe: () => void; onExportIcs: () => void; upcomingCount: number;
  onExportCsv: () => void; doctor: { orphans: number; items: number; events: number }; onFixData: () => void;
  backupLog: Array<{ at: number; kind: string; enc: boolean }>;
  buddy: { name: string; streak: number; trees: number };
}) {
  const [name, setName] = useState(settings.name);
  const [confirm, setConfirm] = useState(false);
  const [backupNudge, setBackupNudge] = useState<string | null>(null);
  const [buddyPaste, setBuddyPaste] = useState('');

  useEffect(() => {
    if (!open) return;
    try {
      const last = Number(localStorage.getItem('flow-last-backup') ?? 0);
      if (!last) setBackupNudge(stats.events > 20 ? 'You have never made a backup yet. One click, ten seconds \u2014 and your progress is safe forever.' : null);
      else {
        const days = Math.floor((Date.now() - last) / 86400000);
        setBackupNudge(days >= 14 ? `Last backup was ${days} days ago. A fresh encrypted one takes ten seconds.` : null);
      }
    } catch { setBackupNudge(null); }
  }, [open, stats.events]);

  useEffect(() => { if (open) { setName(settings.name); setConfirm(false); } }, [open, settings.name]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  const myBuddyCode = (() => {
    try { return btoa(unescape(encodeURIComponent(JSON.stringify({ n: buddy.name, s: buddy.streak, t: buddy.trees })))).slice(0, 64); } catch { return ''; }
  })();
  const friendCode = (() => {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(buddyPaste.trim()))));
      if (o && typeof o.n === 'string' && o.n.trim()) {
        return { name: String(o.n).slice(0, 24), streak: Math.max(0, Math.min(999, Math.round(Number(o.s) || 0))), trees: Math.max(0, Math.min(99999, Math.round(Number(o.t) || 0))) };
      }
    } catch { /* not a code */ }
    return null;
  })();

  const chip = (active: boolean) => `inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-[13px] font-medium cursor-pointer transition-all ${active ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink2)] hover:border-[var(--ink3)]'}`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}
          className="fixed inset-0 z-50 flex justify-end bg-[rgba(34,27,22,0.42)]" onClick={onClose}>
          <motion.aside
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%', transition: { duration: 0.22, ease: [0.55, 0, 1, 0.45] } }} transition={{ type: 'spring', duration: 0.36, bounce: 0.1 }}
            className="h-full w-full max-w-[420px] overflow-y-auto border-l border-[var(--line)] bg-[var(--bg)] p-5 sm:p-6" onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[26px]">Settings</h2>
              <button type="button" onClick={onClose} aria-label="Close settings" className="w-9 h-9 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <Section title="Why flow is free">
              <div className="rounded-[16px] bg-[var(--green-soft)] p-4 ring-1 ring-[var(--green)]/25">
                <p className="display text-[15px] font-semibold tracking-tight text-[var(--ink)]">100% free, forever. Private by design.</p>
                <ul className="mt-2.5 space-y-2 text-[12.5px] font-semibold leading-snug text-[var(--ink2)]">
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> No account, no signup, no paywall — every feature belongs to everyone.</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> Your data lives on this device only. Nothing is ever sent to a server.</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> Works offline — once loaded, flow runs without internet.</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> Backups are encrypted with your own password, so your progress cannot be faked or leaked.</li>
                </ul>
              </div>
            </Section>

            <Section title="You">
              <label className="block text-[13px] font-medium" htmlFor="set-name">Your name</label>
              <input id="set-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => name.trim() !== settings.name && onUpdate({ name: name.trim() })}
                onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} maxLength={30} placeholder="Add a name" className={`${field} mt-2 py-2.5 text-sm`} />
            </Section>

            <Section title="Daily win goal">
              <div className="flex gap-2">
                {[1, 3, 5].map(n => (
                  <button key={n} type="button" onClick={() => onUpdate({ dailyGoal: n })} className={chip(settings.dailyGoal === n)}>{n} win{n === 1 ? '' : 's'}</button>
                ))}
              </div>
            </Section>

            <Section title="Appearance">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onUpdate({ theme: 'light' })} className={chip(settings.theme === 'light')}><Sun className="w-4 h-4" /> Light</button>
                <button type="button" onClick={() => onUpdate({ theme: 'dark' })} className={chip(settings.theme === 'dark')}><Moon className="w-4 h-4" /> Dark</button>
                <button type="button" onClick={() => onUpdate({ theme: 'system' })} className={chip(settings.theme === 'system')}><Monitor className="w-4 h-4" /> Match system</button>
              </div>
              <p className="mt-3 text-[13px] font-medium">Accent colour</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['sunset', 'ocean', 'forest', 'violet'] as const).map(a => (
                  <button key={a} type="button" onClick={() => onUpdate({ accent: a })} aria-pressed={settings.accent === a} title={a}
                    className={`h-9 w-9 rounded-full cursor-pointer transition-transform hover:scale-110 ${settings.accent === a ? 'ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--bg)]' : 'ring-1 ring-[var(--line)]'}`}
                    style={{ background: a === 'sunset' ? '#E8601C' : a === 'ocean' ? '#2F6FE4' : a === 'forest' ? '#2E9D6B' : '#8B5CF6' }}>
                    {settings.accent === a && <Check className="mx-auto h-4 w-4 text-white" strokeWidth={3} />}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div><p className="text-sm font-medium">Readable type</p><p className="text-xs font-bold text-[var(--ink2)]">Dyslexia-friendlier letters, more spacing.</p></div>
                <Switch on={settings.readableFont} onChange={v => onUpdate({ readableFont: v })} label="Readable type" />
              </div>
            </Section>

            <Section title="Feedback">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">Sounds</p><p className="text-xs font-bold text-[var(--ink2)]">Soft chimes for wins, steps, and timer.</p></div>
                  <Switch on={settings.sound} onChange={v => onUpdate({ sound: v })} label="Sounds" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">Reduce motion</p><p className="text-xs font-bold text-[var(--ink2)]">Turns off bouncing, springs, and sliding.</p></div>
                  <Switch on={settings.reduceMotion} onChange={v => onUpdate({ reduceMotion: v })} label="Reduce motion" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">Intro on launch</p><p className="text-xs font-bold text-[var(--ink2)]">A two-second animated opening. Click to skip.</p></div>
                  <Switch on={settings.intro} onChange={v => onUpdate({ intro: v })} label="Intro on launch" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">Break reminders</p><p className="text-xs font-bold text-[var(--ink2)]">After each focus session, offer a three-minute breather.</p></div>
                  <Switch on={settings.focusBreaks} onChange={v => onUpdate({ focusBreaks: v })} label="Break reminders" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">Time blindness bells</p><p className="text-xs font-bold text-[var(--ink2)]">A soft chime every 25 focused minutes, so hours do not vanish.</p></div>
                  <Switch on={settings.focusBells} onChange={v => onUpdate({ focusBells: v })} label="Time blindness bells" />
                </div>
              </div>
            </Section>

            <Section title="Language">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onUpdate({ lang: 'en' })} className={chip(settings.lang === 'en')}>English</button>
                <button type="button" onClick={() => onUpdate({ lang: 'bn' })} className={chip(settings.lang === 'bn')}>বাংলা</button>
              </div>
            </Section>

            <Section title="Daily fuel flavour">
              <div className="flex flex-wrap gap-2">
                {(['all', 'grit', 'calm', 'spark', 'truth'] as const).map(v => (
                  <button key={v} type="button" onClick={() => onUpdate({ quoteVibe: v })} className={chip(settings.quoteVibe === v)}>
                    {v === 'all' ? 'Mix them all' : VIBE_LABELS[v]}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Pip AI (optional)">
              <p className="text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                Add your own Mistral API key to unlock Pip AI — day planning, task breakdowns, and a coach that knows your week. The key is stored only on this device.
              </p>
              <input id="set-ai-key" type="password" value={settings.mistralApiKey} onChange={e => onUpdate({ mistralApiKey: e.target.value.trim() })}
                placeholder="Paste a Mistral API key (console.mistral.ai)" autoComplete="off" className={`${field} mt-3 py-2.5 text-sm`} />
              <label className="mt-3 block text-[13px] font-medium" htmlFor="set-ai-model">Model</label>
              <select id="set-ai-model" value={settings.mistralModel} onChange={e => onUpdate({ mistralModel: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm font-medium text-[var(--ink)] outline-none cursor-pointer">
                <option value="mistral-small-latest">Mistral Small — fast & cheap</option>
                <option value="mistral-medium-latest">Mistral Medium — balanced</option>
                <option value="mistral-large-latest">Mistral Large — sharpest</option>
              </select>
            </Section>

            <Section title="Accountability buddy">
              <p className="text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                Swap codes with a friend and compare progress — no servers, the code holds nothing but a streak and a tree count.
              </p>
              <div className="mt-3 flex items-center gap-2 rounded-[14px] bg-[var(--surface2)] px-3 py-2.5">
                <code className="min-w-0 flex-1 truncate text-[12px] font-bold text-[var(--ink2)]">{myBuddyCode || 'Add your name in Settings to get a code.'}</code>
                <button type="button" disabled={!myBuddyCode}
                  onClick={() => { try { void navigator.clipboard.writeText(myBuddyCode); } catch { /* clipboard optional */ } }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--ink)] px-3 py-1.5 text-[11px] font-semibold text-[var(--bg)] cursor-pointer disabled:opacity-40">
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <input value={buddyPaste} onChange={e => setBuddyPaste(e.target.value)} placeholder="Paste a friend's code"
                maxLength={80} className={`${field} mt-2 py-2.5 text-sm`} />
              {friendCode && (
                <div className="mt-2 rounded-[14px] bg-[var(--green-soft)] p-3.5">
                  <p className="text-[13px] font-semibold text-[var(--ink)]">{friendCode.name}</p>
                  <p className="mono mt-0.5 text-[12px] font-bold text-[var(--ink2)]">
                    {friendCode.streak}-day streak · {friendCode.trees} trees — vs your {buddy.streak}-day streak and {buddy.trees} trees.
                  </p>
                  <p className="mt-1 text-[12px] font-semibold text-[var(--ink2)]">
                    {buddy.streak > friendCode.streak ? 'You are ahead — text them some encouragement.' : buddy.streak < friendCode.streak ? 'They are ahead — time for one focus session.' : 'Dead heat. Race to the next tree.'}
                  </p>
                </div>
              )}
            </Section>

            <Section title="Your data">
              <p className="text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                Saved on this device ({BACKEND_LABEL[stats.backend]}). Nothing is sent anywhere.
              </p>
              <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">
                {stats.items} goals &amp; notes · {stats.events} events · {stats.anchors} anchors · {stats.reviews} reviews
              </p>
              {stats.error && <p className="mt-2 rounded-[10px] bg-[var(--red-soft)] px-3 py-2 text-xs font-bold text-[var(--red)]">Last save had a problem: {stats.error}</p>}
              {backupNudge && <p className="mt-2 rounded-[10px] bg-[var(--yellow-soft)] px-3 py-2 text-xs font-bold leading-relaxed text-[var(--ink2)]">{backupNudge}</p>}
              {stats.example && <p className="mt-2 rounded-[10px] bg-[var(--yellow-soft)] px-3 py-2 text-xs font-bold text-[var(--ink2)]">Example data is loaded. It is mixed with anything you added since.</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={onExport} className={ghost}><Download className="w-4 h-4" /> Export backup</button>
                <label className={`${ghost} cursor-pointer`}>
                  <Upload className="w-4 h-4" /> Import backup
                  <input type="file" accept="application/json,.json" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
                </label>
                <button type="button" onClick={onExportIcs} disabled={upcomingCount === 0} className={`${ghost} col-span-2 disabled:cursor-not-allowed disabled:opacity-40`}>
                  <Calendar className="w-4 h-4" /> {upcomingCount === 0 ? 'No dated goals to export yet' : `Export ${upcomingCount} upcoming goal${upcomingCount === 1 ? '' : 's'} to calendar (.ics)`}
                </button>
                <button type="button" onClick={onExportCsv} disabled={doctor.items === 0} className={`${ghost} col-span-2 disabled:cursor-not-allowed disabled:opacity-40`}>
                  <FileSpreadsheet className="w-4 h-4" /> Export as CSV (for spreadsheets)
                </button>
              </div>

              <div className="mt-3 rounded-[14px] bg-[var(--surface2)] p-3.5">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]"><Wrench className="h-3.5 w-3.5 text-[var(--accent)]" /> Data doctor</p>
                {doctor.orphans > 0 ? (
                  <>
                    <p className="mt-1 text-[12px] font-bold text-[var(--ink2)]">{doctor.orphans} event{doctor.orphans === 1 ? '' : 's'} point at deleted goals. Cleaning them keeps your charts honest.</p>
                    <button type="button" onClick={onFixData} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-[12px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-90">
                      <Sparkles className="h-3 w-3" /> Clean up now
                    </button>
                  </>
                ) : (
                  <p className="mt-1 text-[12px] font-bold text-[var(--ink2)]">All {doctor.events} events check out. Your data is tidy.</p>
                )}
              </div>

              {backupLog.length > 0 && (
                <div className="mt-3">
                  <p className="text-[12px] font-bold text-[var(--ink3)]">Backup history</p>
                  <ul className="mt-1.5 space-y-1">
                    {backupLog.slice(0, 5).map(b => (
                      <li key={b.at} className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--surface2)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--ink2)]">
                        <span>{b.kind === 'export' ? 'Exported' : 'Imported'}</span>
                        <span className="flex items-center gap-1.5">
                          {b.enc && <span className="rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--green)]">encrypted</span>}
                          <Clock className="h-3 w-3 text-[var(--ink3)]" />
                          {new Date(b.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {stats.example && (
                <button type="button" onClick={onRemoveExample} className={`${ghost} mt-2 w-full`}><Inbox className="w-4 h-4" /> Remove example data</button>
              )}
              {!confirm ? (
                <button type="button" onClick={() => setConfirm(true)} className="mt-3 text-[13px] font-medium text-[var(--red)] hover:underline cursor-pointer">Erase everything</button>
              ) : (
                <div className="mt-3 rounded-[14px] bg-[var(--red-soft)] p-3.5">
                  <p className="text-[13px] font-medium text-[var(--red)]">Erase every goal, note, review and event on this device?</p>
                  <p className="mt-0.5 text-xs font-bold text-[var(--ink2)]">This cannot be undone. Export a backup first if you might want it back.</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => { setConfirm(false); onWipe(); }} className="inline-flex items-center gap-2 rounded-full bg-[var(--red)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer hover:opacity-90"><Trash2 className="w-4 h-4" /> Erase</button>
                    <button type="button" onClick={() => setConfirm(false)} className={ghost}>Cancel</button>
                  </div>
                </div>
              )}
            </Section>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
