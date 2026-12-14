import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Download, Inbox, Minus, Monitor, Moon, Plus, Sun, Trash2, Upload, X, Calendar, } from 'lucide-react';
import { LANG_LABEL, LANG_ORDER, type Lang } from '../lib/i18n';
import { AI_PROVIDER_IDS, aiProvider } from '../lib/ai';
import { useT, domainLabel, energyLabel, translateAge, providerNote, backendLabel, vibeLabel } from '../lib/i18n';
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

const PRESETS = ['obPresetMeds', 'obPresetWater', 'obPresetMove', 'obPresetRead', 'obPresetTidy'] as const;
const GOALS: Array<[number, 'obGentle' | 'obSteady' | 'obAmbitious']> = [[1, 'obGentle'], [3, 'obSteady'], [5, 'obAmbitious']];

export function Onboarding({ image, onFinish, captureImage, wellbeingImage }: { image: string; onFinish: (r: OnboardResult) => void; captureImage?: string; wellbeingImage?: string }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(3);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const t = useT();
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
              <p className="eyebrow !text-[#0F2440]/70">{t.obLocalFirst}</p>
              <h2 className="mt-4 max-w-[12ch] text-[clamp(30px,3.4vw,44px)] leading-[1.02] text-[#0F2440]">{t.obTitle}</h2>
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
                  <p className={kicker}>{t.obWelcome}</p>
                  <h1 className="mt-2 text-[36px] leading-[1.02]">{t.obHey}</h1>
                  <p className="mt-3 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">
                    {t.obIntro}
                  </p>
                  <label className="mt-6 block text-[13px] font-medium" htmlFor="ob-name">{t.obNameQ}</label>
                  <input id="ob-name" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') setStep(1); }}
                    placeholder={t.obNamePh} autoComplete="name" maxLength={30} className={`${field} mt-2`} />
                  <button type="button" onClick={() => setStep(1)} className={`${primary} mt-6 w-full`}>{t.continue}</button>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>{t.obStep1}</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">{t.obGoodDay}</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">{t.obGoodDaySub}</p>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    {GOALS.map(([n, tag]) => (
                      <button key={n} type="button" onClick={() => setGoal(n)}
                        className={`rounded-[14px] border-2 p-3 text-center cursor-pointer transition-all ${goal === n ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink3)]'}`}>
                        <span className="mono block text-[26px] font-semibold leading-none">{n}</span>
                        <span className="mt-1 block text-xs font-medium text-[var(--ink2)]">{t.winsOf(n)} · {t[tag]}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-6 flex gap-2">
                    <button type="button" onClick={() => setStep(0)} className={ghost}>{t.back}</button>
                    <button type="button" onClick={() => setStep(2)} className={`${primary} flex-1`}>{t.continue}</button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>{t.obStep2}</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">{t.obMind}</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">{t.obMindSub}</p>
                  {captureImage && <img src={captureImage} alt="" className="mt-4 h-24 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 46%' }} />}
                  <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder={t.obMindPh} rows={5} className={`${field} mt-4 resize-none`} />
                  <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">
                    {goals.length === 0 ? t.obNothingYet : t.goalsForToday(goals.length)}
                  </p>
                  <div className="mt-5 flex gap-2">
                    <button type="button" onClick={() => setStep(1)} className={ghost}>{t.back}</button>
                    <button type="button" onClick={() => setStep(3)} className={`${primary} flex-1`}>
                      {goals.length === 0 ? t.obSkip : t.obAddGoals(goals.length)}
                    </button>
                  </div>
                  <button type="button" onClick={() => onFinish({ name, dailyGoal: goal, firstGoals: [], anchors: [], example: true })}
                    className="mt-4 w-full rounded-[14px] bg-[var(--surface2)] px-4 py-3 text-left text-[13px] font-bold leading-relaxed text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer transition-colors">
                    <span className="font-semibold text-[var(--ink)]">{t.obJustLooking}</span> {t.obJustLookingSub}
                  </button>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-7">
                  <p className={kicker}>{t.obStep3}</p>
                  <h2 className="mt-2 text-[30px] leading-[1.05]">{t.obAnchors}</h2>
                  <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">{t.obAnchorsSub}</p>
                  {wellbeingImage && <img src={wellbeingImage} alt="" className="mt-4 h-24 w-full rounded-[14px] object-cover" style={{ objectPosition: 'center 49%' }} />}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {PRESETS.map((p, i) => {
                      const on = picked.includes(p);
                      return (
                        <button key={p} type="button" onClick={() => toggle(p)}
                          className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-medium cursor-pointer transition-all ${on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink2)] hover:border-[var(--ink3)]'}`}>
                          <span className="w-3 h-3 rounded-full" style={{ background: ANCHOR_COLORS[i % ANCHOR_COLORS.length] }} />
                          {t[p as keyof typeof t] as string}
                          {on && <Check className="w-4 h-4 text-[var(--accent)]" strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex gap-2">
                    <button type="button" onClick={() => setStep(2)} className={ghost}>{t.back}</button>
                    <button type="button" onClick={() => onFinish({ name, dailyGoal: goal, firstGoals: goals, anchors: picked.map(k => String(t[k as keyof typeof t])), example: false })} className={`${primary} flex-1`}>
                      {picked.length === 0 ? t.finish : t.obAddAnchors(picked.length)}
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
  const t = useT();
  const act = (fn: () => void) => { fn(); setDone(d => d + 1); };

  return (
    <Sheet open onClose={onClose} label={t.triage} maxWidth="max-w-xl">
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className={kicker}>{t.triage}</p>
            <p className="mono mt-1 text-sm font-bold text-[var(--ink2)]">{notes.length === 0 ? t.triageClear : t.triageLeft(notes.length, done)}</p>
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
            <h3 className="mt-4 text-[24px] font-semibold tracking-tight">{t.triageZero}</h3>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">{t.triageZeroSub}</p>
            <button type="button" onClick={onClose} className={`${primary} mt-6`}>{t.done}</button>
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
                <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">{t.captured} {translateAge(t, cur.createdAtLabel)}</p>
                {Date.now() - cur.createdAt > 86_400_000 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E9A800]/15 px-2.5 py-1 text-[11px] font-semibold text-[#B98A00]">
                    <Clock className="h-3 w-3" /> {t.triageSitting}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-5 text-[13px] font-medium">{t.triageIfGoal}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select value={domain} onChange={e => setDomain(e.target.value as DomainSegment)} className={selectCls} aria-label={t.area}>
                {DOMAINS.map(d => <option key={d} value={d}>{domainLabel(t, d)}</option>)}
              </select>
              <select value={energy} onChange={e => setEnergy(e.target.value as EnergyLevel)} className={selectCls} aria-label={t.energy}>
                {ENERGIES.map(en => <option key={en} value={en}>{energyLabel(t, en)}</option>)}
              </select>
              <select value={mins} onChange={e => setMins(Number(e.target.value))} className={`${selectCls} mono`} aria-label="Minutes">
                {[5, 10, 15, 25, 45].map(m => <option key={m} value={m}>{m} min</option>)}
              </select>
              <div className="flex rounded-full bg-[var(--surface2)] p-1">
                {(['today', 'tomorrow', 'someday'] as Plan[]).map(p => (
                  <button key={p} type="button" onClick={() => setPlan(p)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer transition-all ${plan === p ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--ink2)]'}`}>
                    {t[`${p}Plan` as keyof typeof t] as string}
                  </button>
                ))}
              </div>
              <span className="ml-auto"><EnergyDots energy={energy} /></span>
            </div>

            <div className="mt-6 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr]">
              <button type="button" onClick={() => act(() => onConvert(cur.id, { domain, energy, timeEstimateMin: mins, plan }))} className={primary}>
                <Check className="w-4 h-4" strokeWidth={3} /> {t.makeGoal}
              </button>
              <button type="button" onClick={() => act(() => onFile(cur.id))} className={ghost}>{t.keepAsNote}</button>
              <button type="button" onClick={() => act(() => onDelete(cur.id))} className={`${ghost} text-[var(--red)]`}>
                <Trash2 className="w-4 h-4" /> {t.letItGo}
              </button>
            </div>
            <p className="mt-4 text-center text-xs font-bold text-[var(--ink3)]">{t.triageUndoHint}</p>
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


export function SettingsDrawer({ open, onClose, settings, onUpdate, stats, onExport, onImport, onRemoveExample, onWipe, onExportIcs, upcomingCount }: {
  open: boolean; onClose: () => void; settings: Settings; onUpdate: (patch: Partial<Settings>) => void; stats: DataStats;
  onExport: () => void; onImport: (file: File) => void; onRemoveExample: () => void; onWipe: () => void; onExportIcs: () => void; upcomingCount: number;
}) {
  const [name, setName] = useState(settings.name);
  const [confirm, setConfirm] = useState(false);
  const [backupNudge, setBackupNudge] = useState<string | null>(null);
  const t = useT();

  useEffect(() => {
    if (!open) return;
    try {
      const last = Number(localStorage.getItem('flow-last-backup') ?? 0);
      if (!last) setBackupNudge(stats.events > 20 ? t.backupNever : null);
      else {
        const days = Math.floor((Date.now() - last) / 86400000);
        setBackupNudge(days >= 14 ? t.backupAgo(days) : null);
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
              <h2 className="text-[26px]">{t.settings}</h2>
              <button type="button" onClick={onClose} aria-label="Close settings" className="w-9 h-9 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <Section title={t.setFree}>
              <div className="rounded-[16px] bg-[var(--green-soft)] p-4 ring-1 ring-[var(--green)]/25">
                <p className="display text-[15px] font-semibold tracking-tight text-[var(--ink)]">{t.setFreeTitle}</p>
                <ul className="mt-2.5 space-y-2 text-[12.5px] font-semibold leading-snug text-[var(--ink2)]">
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> {t.setFree1}</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> {t.setFree2}</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> {t.setFree3}</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" /> {t.setFree4}</li>
                </ul>
              </div>
            </Section>

            <Section title={t.setYou}>
              <label className="block text-[13px] font-medium" htmlFor="set-name">{t.setYourName}</label>
              <input id="set-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => name.trim() !== settings.name && onUpdate({ name: name.trim() })}
                onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} maxLength={30} placeholder={t.setNamePh} className={`${field} mt-2 py-2.5 text-sm`} />
            </Section>

            <Section title={t.setDailyGoal}>
              {(() => {
                const stepBtn = 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line-strong)] text-[var(--ink2)] cursor-pointer transition-all hover:text-[var(--ink)] hover:border-[var(--ink3)] active:scale-90 disabled:opacity-35 disabled:cursor-not-allowed';
                const goal = settings.dailyGoal;
                return (
                  <div>
                    <div className="flex items-center justify-center gap-4 rounded-[14px] border border-[var(--line)] bg-[var(--surface2)] py-2.5">
                      <button type="button" aria-label="Fewer wins per day" disabled={goal <= 1} onClick={() => onUpdate({ dailyGoal: Math.max(1, goal - 1) })} className={stepBtn}><Minus className="h-4 w-4" /></button>
                      <motion.span key={goal} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
                        className="mono min-w-[96px] text-center text-[13px] font-semibold text-[var(--ink)]">{t.winsOf(goal)}</motion.span>
                      <button type="button" aria-label="More wins per day" disabled={goal >= 10} onClick={() => onUpdate({ dailyGoal: Math.min(10, goal + 1) })} className={stepBtn}><Plus className="h-4 w-4" /></button>
                    </div>
                    <p className="mt-2 text-center text-[11px] font-bold text-[var(--ink3)]">{t.setGoalRange}</p>
                  </div>
                );
              })()}
            </Section>

            <Section title={t.setAppearance}>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onUpdate({ theme: 'light' })} className={chip(settings.theme === 'light')}><Sun className="w-4 h-4" /> {t.themeLight}</button>
                <button type="button" onClick={() => onUpdate({ theme: 'dark' })} className={chip(settings.theme === 'dark')}><Moon className="w-4 h-4" /> {t.themeDark}</button>
                <button type="button" onClick={() => onUpdate({ theme: 'system' })} className={chip(settings.theme === 'system')}><Monitor className="w-4 h-4" /> {t.themeSystem}</button>
              </div>
            </Section>

            <Section title={t.setFeedback}>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">{t.setSounds}</p><p className="text-xs font-bold text-[var(--ink2)]">{t.setSoundsSub}</p></div>
                  <Switch on={settings.sound} onChange={v => onUpdate({ sound: v })} label={t.setSounds} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">{t.setMotion}</p><p className="text-xs font-bold text-[var(--ink2)]">{t.setMotionSub}</p></div>
                  <Switch on={settings.reduceMotion} onChange={v => onUpdate({ reduceMotion: v })} label={t.setMotion} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">{t.setIntro}</p><p className="text-xs font-bold text-[var(--ink2)]">{t.setIntroSub}</p></div>
                  <Switch on={settings.intro} onChange={v => onUpdate({ intro: v })} label={t.setIntro} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">{t.setBreaks}</p><p className="text-xs font-bold text-[var(--ink2)]">{t.setBreaksSub}</p></div>
                  <Switch on={settings.focusBreaks} onChange={v => onUpdate({ focusBreaks: v })} label={t.setBreaks} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-medium">{t.setBells}</p><p className="text-xs font-bold text-[var(--ink2)]">{t.setBellsSub}</p></div>
                  <Switch on={settings.focusBells} onChange={v => onUpdate({ focusBells: v })} label={t.setBells} />
                </div>
              </div>
            </Section>

            <Section title={t.setLanguage}>
              {(() => {
                const idx = LANG_ORDER.indexOf(settings.lang as Lang);
                const step = (dir: number) => onUpdate({ lang: LANG_ORDER[(idx + dir + LANG_ORDER.length) % LANG_ORDER.length] });
                const stepBtn = 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line-strong)] text-[var(--ink2)] cursor-pointer transition-all hover:text-[var(--ink)] hover:border-[var(--ink3)] active:scale-90';
                return (
                  <div>
                    <div className="flex items-center justify-center gap-4 rounded-[14px] border border-[var(--line)] bg-[var(--surface2)] py-2.5">
                      <button type="button" aria-label="Previous language" onClick={() => step(-1)} className={stepBtn}><Minus className="h-4 w-4" /></button>
                      <motion.span key={settings.lang} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
                        className="mono min-w-[96px] text-center text-[13px] font-semibold text-[var(--ink)]">{LANG_LABEL[settings.lang as Lang]}</motion.span>
                      <button type="button" aria-label="Next language" onClick={() => step(1)} className={stepBtn}><Plus className="h-4 w-4" /></button>
                    </div>
                    <p className="mt-2 text-center text-[11px] font-bold text-[var(--ink3)]">{t.langOnlyEnRu}</p>
                  </div>
                );
              })()}
            </Section>

            <Section title={t.setQuoteFlavor}>
              <div className="flex flex-wrap gap-2">
                {(['all', 'grit', 'calm', 'spark', 'truth'] as const).map(v => (
                  <button key={v} type="button" onClick={() => onUpdate({ quoteVibe: v })} className={chip(settings.quoteVibe === v)}>
                    {v === 'all' ? t.qcMixAll : vibeLabel(t, VIBE_LABELS[v])}
                  </button>
                ))}
              </div>
            </Section>

            <Section title={t.setPipAi}>
              {(() => {
                const idx = AI_PROVIDER_IDS.indexOf(settings.aiProvider);
                const step = (dir: number) => onUpdate({ aiProvider: AI_PROVIDER_IDS[(idx + dir + AI_PROVIDER_IDS.length) % AI_PROVIDER_IDS.length] });
                const provider = aiProvider(settings.aiProvider);
                const model = settings.aiModels[provider.id];
                const stepBtn = 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface)] border border-[var(--line-strong)] text-[var(--ink2)] cursor-pointer transition-all hover:text-[var(--ink)] hover:border-[var(--ink3)] active:scale-90';
                return (
                  <div>
                    <p className="text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                      {t.setPipAiSub}
                    </p>
                    <div className="mt-3 flex items-center justify-center gap-4 rounded-[14px] border border-[var(--line)] bg-[var(--surface2)] py-2.5">
                      <button type="button" aria-label="Previous AI provider" onClick={() => step(-1)} className={stepBtn}><Minus className="h-4 w-4" /></button>
                      <motion.span key={provider.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
                        className="mono min-w-[96px] text-center text-[13px] font-semibold text-[var(--ink)]">{provider.label}</motion.span>
                      <button type="button" aria-label="Next AI provider" onClick={() => step(1)} className={stepBtn}><Plus className="h-4 w-4" /></button>
                    </div>
                    <input id="set-ai-key" type="password" value={settings.aiKeys[provider.id]} onChange={e => onUpdate({ aiKeys: { ...settings.aiKeys, [provider.id]: e.target.value.trim() } })}
                      placeholder={`Paste your ${provider.label} API key (${provider.keyLabel})`} autoComplete="off" className={`${field} mt-3 py-2.5 text-sm`} />
                    {provider.models.length > 0 ? (
                      <>
                        <label className="mt-3 block text-[13px] font-medium" htmlFor="set-ai-model">{t.model}</label>
                        <select id="set-ai-model" value={model} onChange={e => onUpdate({ aiModels: { ...settings.aiModels, [provider.id]: e.target.value } })}
                          className="mt-1.5 w-full rounded-[14px] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm font-medium text-[var(--ink)] outline-none cursor-pointer">
                          {provider.models.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                        </select>
                      </>
                    ) : (
                      <>
                        <label className="mt-3 block text-[13px] font-medium" htmlFor="set-ai-model">{t.modelId}</label>
                        <input id="set-ai-model" type="text" value={model} onChange={e => onUpdate({ aiModels: { ...settings.aiModels, [provider.id]: e.target.value.trim() } })}
                          placeholder="e.g. openrouter/free or nvidia/nemotron-3.5-lightning:free" autoComplete="off" list="ai-or-models" className={`${field} mt-1.5 py-2.5 text-sm`} />
                        <datalist id="ai-or-models">
                          <option value="openrouter/free">Auto — picks a free model with tools</option>
                          <option value="nvidia/nemotron-3.5-lightning:free">Nemotron 3.5 Lightning — tools, 1M ctx</option>
                          <option value="baidu/ernie-5.5-flash-preview:free">ERNIE 5.5 Flash — tools, agentic</option>
                          <option value="google/gemma-4-31b-it:free">Gemma 4 31B — chat only</option>
                        </datalist>
                      </>
                    )}
                    <p className="mt-2 text-[11px] font-bold leading-relaxed text-[var(--ink3)]">
                      {t.freeKey} <a href={provider.keyUrl} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">{provider.keyLabel}</a>
                      {provider.note ? ` · ${providerNote(t, provider.id)}` : ''}
                    </p>
                  </div>
                );
              })()}
            </Section>

            <Section title={t.setYourData}>
              <p className="text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                {t.setSavedOn} ({backendLabel(t, stats.backend)}). {t.setNothingSent}
              </p>
              <p className="mono mt-2 text-xs font-bold text-[var(--ink3)]">
                {t.setStats(stats.items, stats.events, stats.anchors, stats.reviews)}
              </p>
              {stats.error && <p className="mt-2 rounded-[10px] bg-[var(--red-soft)] px-3 py-2 text-xs font-bold text-[var(--red)]">{t.setSaveProblem} {stats.error}</p>}
              {backupNudge && <p className="mt-2 rounded-[10px] bg-[var(--yellow-soft)] px-3 py-2 text-xs font-bold leading-relaxed text-[var(--ink2)]">{backupNudge}</p>}
              {stats.example && <p className="mt-2 rounded-[10px] bg-[var(--yellow-soft)] px-3 py-2 text-xs font-bold text-[var(--ink2)]">{t.setExampleLoaded}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={onExport} className={ghost}><Download className="w-4 h-4" /> {t.setExport}</button>
                <label className={`${ghost} cursor-pointer`}>
                  <Upload className="w-4 h-4" /> {t.setImport}
                  <input type="file" accept="application/json,.json" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
                </label>
                <button type="button" onClick={onExportIcs} disabled={upcomingCount === 0} className={`${ghost} col-span-2 disabled:cursor-not-allowed disabled:opacity-40`}>
                  <Calendar className="w-4 h-4" /> {upcomingCount === 0 ? t.setNoIcs : t.setExportIcs(upcomingCount)}
                </button>
              </div>
              {stats.example && (
                <button type="button" onClick={onRemoveExample} className={`${ghost} mt-2 w-full`}><Inbox className="w-4 h-4" /> {t.setRemoveExample}</button>
              )}
              {!confirm ? (
                <button type="button" onClick={() => setConfirm(true)} className="mt-3 text-[13px] font-medium text-[var(--red)] hover:underline cursor-pointer">{t.setEraseAll}</button>
              ) : (
                <div className="mt-3 rounded-[14px] bg-[var(--red-soft)] p-3.5">
                  <p className="text-[13px] font-medium text-[var(--red)]">{t.setEraseConfirm}</p>
                  <p className="mt-0.5 text-xs font-bold text-[var(--ink2)]">{t.setEraseWarning}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => { setConfirm(false); onWipe(); }} className="inline-flex items-center gap-2 rounded-full bg-[var(--red)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer hover:opacity-90"><Trash2 className="w-4 h-4" /> {t.erase}</button>
                    <button type="button" onClick={() => setConfirm(false)} className={ghost}>{t.cancel}</button>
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
