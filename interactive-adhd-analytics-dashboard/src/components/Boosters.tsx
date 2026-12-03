import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Check, Coffee, Dices, Flame, Gift, Hourglass, Mic, MicOff, Play, Plus,
  Shield, Snowflake, Sparkles, Timer, Users, X, Zap,
} from 'lucide-react';
import { ItemView } from '../data/adhdData';
import { SPRING, useVoiceCapture } from './Motion';
import { Sheet } from './Sheet';
import { IconCircle } from './Pieces';
import { playBell, playPop, playWin } from '../lib/sound';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] active:scale-95';

const pad = 'p-6 sm:p-8';
/** Escape handling now lives in <Sheet>; kept as a no-op so call sites stay simple. */
function useEsc(_open: boolean, _onClose: () => void) { /* handled by <Sheet> */ }

/* =============================== 1. Booster bar =============================== */
export type BoosterId = 'bodydouble' | 'dump' | 'shuffle' | 'dopamine' | 'transition' | 'freeze';

export function BoosterBar({ onOpen, freezeAvailable, hyperfocusMin }: {
  onOpen: (id: BoosterId) => void; freezeAvailable: number; hyperfocusMin: number;
}) {
  const items: Array<{ id: BoosterId; label: string; sub: string }> = [
    { id: 'bodydouble', label: 'Body double', sub: 'Sit and work beside Pip' },
    { id: 'dump', label: 'Brain-dump sprint', sub: 'Sixty seconds, everything out' },
    { id: 'shuffle', label: 'Pick for me', sub: 'Let a wheel choose the next goal' },
    { id: 'dopamine', label: 'Dopamine menu', sub: 'Choose a reward on purpose' },
    { id: 'transition', label: 'Switch gears', sub: 'A three-step task change' },
    { id: 'freeze', label: 'Streak freeze', sub: freezeAvailable ? `${freezeAvailable} token${freezeAvailable === 1 ? '' : 's'} ready` : 'Earned at a 7-day streak' },
  ];
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} aria-label="ADHD boosters">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[22px] leading-tight">When a list is not enough</h2>
        {hyperfocusMin >= 90 && (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)]">
            <Shield className="h-4 w-4" /> {Math.round(hyperfocusMin)} minutes deep. Water, stretch?
          </span>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((b, i) => (
          <motion.button key={b.id} type="button" whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: i * 0.03 }}
            onClick={() => onOpen(b.id)}
            className="group border-t border-[var(--line-strong)] pt-3 pb-2 text-left cursor-pointer transition-colors hover:border-[var(--accent)]">
            <dt className="flex items-center justify-between gap-2 text-[14px] font-semibold text-[var(--ink)]">
              {b.label}
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink3)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </dt>
            <dd className="mt-0.5 text-[12px] leading-snug text-[var(--ink3)]">{b.sub}</dd>
          </motion.button>
        ))}
      </dl>
    </motion.section>
  );
}

/* =============================== 2. Body double =============================== */
const PIP_LINES = [
  'I am right here, working too.',
  'No need to talk. Just stay.',
  'Half done is still done.',
  'Stuck? Do the ugliest version.',
  'Sip water. I will wait.',
  'You are allowed to go slowly.',
  'One more minute together.',
];

export function BodyDoubleModal({ open, item, sound, onClose, onSession, onComplete }: {
  open: boolean; item: ItemView | null; sound: boolean; onClose: () => void;
  onSession: (minutes: number) => void; onComplete: (id: string) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [line, setLine] = useState(0);
  const logged = useRef(0);
  useEsc(open, onClose);

  useEffect(() => { if (!open) { setElapsed(0); setRunning(false); logged.current = 0; } }, [open]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLine(l => (l + 1) % PIP_LINES.length), 20000);
    return () => clearInterval(t);
  }, [running]);

  const flush = () => {
    const mins = Math.floor((elapsed - logged.current) / 60);
    if (mins >= 1) { onSession(mins); logged.current += mins * 60; }
  };
  const leave = () => { flush(); onClose(); };
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <Sheet open={open} onClose={leave} label="Dialog">
          <div className={`${pad} `}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--blue)]"><Users className="w-4 h-4" /> Body doubling</span>
              <button type="button" onClick={leave} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <h2 className="mt-3 text-[28px] leading-[1.05]">Work beside someone, quietly</h2>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">Many ADHD brains start faster when someone else is simply present. Pip stays on screen while you work. Minutes are saved to your goal.</p>

            {item && (
              <div className="mt-4 flex items-center gap-3 rounded-[14px] bg-[var(--surface2)] p-3">
                <IconCircle domain={item.domain} size="sm" />
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</p>
                <span className="mono text-[11px] font-bold text-[var(--ink3)]">{item.timeEstimateMin}m</span>
              </div>
            )}

            {/* Pip "desk" scene */}
            <div className="relative mt-4 h-44 overflow-hidden rounded-[20px] bg-[var(--sky)]">
              <motion.div className="absolute left-6 bottom-6 w-16 h-20 rounded-t-full rounded-b-2xl bg-[#1E2F45]" animate={{ y: running ? [0, -2, 0] : 0 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                <div className="absolute left-3 top-6 w-10 h-11 rounded-t-full rounded-b-xl bg-white" />
                <div className="absolute left-5 top-9 w-1.5 h-1.5 rounded-full bg-[#1E2F45]" />
                <div className="absolute left-9 top-9 w-1.5 h-1.5 rounded-full bg-[#1E2F45]" />
                <div className="absolute left-7 top-11 w-2 h-1.5 rounded-sm bg-[#FF9A4D]" />
              </motion.div>
              <div className="absolute left-24 bottom-6 w-28 h-3 rounded-full bg-[#1E2F45]/25" />
              <motion.div className="absolute left-28 bottom-9 w-16 h-10 rounded-md bg-white/90 shadow" animate={{ opacity: running ? [0.9, 1, 0.9] : 0.9 }} transition={{ duration: 1.6, repeat: Infinity }}>
                <div className="m-2 space-y-1">
                  <motion.div className="h-1 rounded bg-[#5BB8FF]" animate={{ width: running ? ['30%', '80%', '55%'] : '40%' }} transition={{ duration: 3, repeat: Infinity }} />
                  <div className="h-1 w-2/3 rounded bg-[#FFC531]" />
                  <div className="h-1 w-1/2 rounded bg-[#2BB673]" />
                </div>
              </motion.div>
              <AnimatePresence mode="wait">
                <motion.div key={line} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute right-4 top-4 max-w-[200px] rounded-[14px] bg-white/95 px-3 py-2 shadow">
                  <p className="text-[12px] font-medium text-[#2A2018]">{running ? PIP_LINES[line] : 'Press start and I will sit with you.'}</p>
                </motion.div>
              </AnimatePresence>
              <div className="absolute left-1/2 -translate-x-1/2 bottom-4 mono text-[28px] font-semibold text-white">{mm}:{ss}</div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { setRunning(r => !r); if (!running && sound) playPop(); }} className={primary}>
                {running ? 'Pause' : <><Play className="w-4 h-4 fill-current" /> Start sitting together</>}
              </button>
              {item && elapsed >= 60 && (
                <button type="button" onClick={() => { flush(); onComplete(item.id); if (sound) playWin(); onClose(); }} className={`${ghost} text-[var(--green)]`}>
                  <Check className="w-4 h-4" /> Done, that's a win
                </button>
              )}
              <span className="text-[11px] font-bold text-[var(--ink3)]">Saves every full minute.</span>
            </div>
          </div>
        </Sheet>
  );
}

/* =============================== 3. Brain-dump sprint =============================== */
export function DumpSprintModal({ open, onClose, onAdd, onFinish }: {
  open: boolean; onClose: () => void; onAdd: (title: string) => void; onFinish: (count: number) => void;
}) {
  const [left, setLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [text, setText] = useState('');
  const [caught, setCaught] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const voice = useVoiceCapture(t => setText(t));
  useEsc(open, onClose);

  useEffect(() => { if (open) { setLeft(60); setRunning(false); setText(''); setCaught([]); } }, [open]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (left === 0 && running) { setRunning(false); playBell(); } }, [left, running]);

  const add = () => {
    const t = text.trim();
    if (!t) return;
    onAdd(t);
    setCaught(c => [t, ...c]);
    setText('');
    playPop();
    inputRef.current?.focus();
  };
  const done = () => { if (caught.length) onFinish(caught.length); onClose(); };

  return (
    <Sheet open={open} onClose={done} label="Dialog">
          <div className={`${pad} `}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#B07A00]"><Zap className="w-4 h-4" /> Brain-dump sprint</span>
              <button type="button" onClick={done} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <h2 className="mt-3 text-[28px] leading-[1.05]">Sixty seconds. Everything out.</h2>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">No sorting, no judging. Type or speak each thought, press Enter, repeat. Everything lands in your inbox to triage later.</p>

            <div className="mt-5 flex items-center gap-4">
              <div className="relative w-20 h-20 shrink-0">
                <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="var(--surface3)" strokeWidth="8" />
                  <motion.circle cx="40" cy="40" r="34" fill="none" stroke="#E9A800" strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 34} animate={{ strokeDashoffset: 2 * Math.PI * 34 * (1 - left / 60) }} transition={{ duration: 0.9, ease: 'linear' }} />
                </svg>
                <span className="mono absolute inset-0 flex items-center justify-center text-[22px] font-semibold">{left}</span>
              </div>
              <div className="flex-1">
                <p className="display mono text-[34px] leading-none">{caught.length}</p>
                <p className="text-xs font-bold text-[var(--ink3)]">thoughts caught</p>
              </div>
              {!running && left === 60 && (
                <button type="button" onClick={() => { setRunning(true); setTimeout(() => inputRef.current?.focus(), 50); }} className={primary}><Play className="w-4 h-4 fill-current" /> Go</button>
              )}
            </div>

            <form className="mt-4 flex items-center gap-1.5 rounded-full bg-[var(--surface2)] p-1.5 pl-4" onSubmit={e => { e.preventDefault(); add(); }}>
              <input ref={inputRef} value={text} onChange={e => setText(e.target.value)} placeholder={running ? 'Next thought…' : 'Press Go to start the clock'} maxLength={160}
                className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none placeholder:text-[var(--ink3)]" />
              {voice.supported && (
                <button type="button" onClick={voice.toggle} aria-label="Speak" className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer ${voice.listening ? 'bg-[var(--red)] text-white mic-pulse' : 'bg-[var(--surface)] text-[var(--ink2)]'}`}>
                  {voice.listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              )}
              <button type="submit" disabled={!text.trim()} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--ink)] text-[var(--bg)] px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40"><Plus className="w-3.5 h-3.5" /> Catch</button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5 min-h-[28px]">
              <AnimatePresence>
                {caught.map((c, i) => (
                  <motion.span key={`${c}-${i}`} layout initial={{ opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={SPRING}
                    className="rounded-full bg-[var(--yellow-soft)] px-2.5 py-1 text-[11px] font-medium text-[#8A5E00] dark:text-[#FFD166] max-w-[220px] truncate">{c}</motion.span>
                ))}
              </AnimatePresence>
            </div>

            {(left === 0 || caught.length > 0) && (
              <button type="button" onClick={done} className={`${primary} mt-4 w-full`}>
                <Check className="w-4 h-4" /> {caught.length ? `Save ${caught.length} to inbox (+${15 + caught.length * 3} XP)` : 'Close'}
              </button>
            )}
          </div>
        </Sheet>
  );
}

/* =============================== 4. Shuffle wheel =============================== */
const WHEEL_COLORS = ['#FF6B6B', '#5BB8FF', '#FFC531', '#8BD17C', '#B79CFF', '#FF9A4D', '#EC4899', '#2BB673'];

export function ShuffleModal({ open, pool, onClose, onPick }: {
  open: boolean; pool: ItemView[]; onClose: () => void; onPick: (item: ItemView) => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [picked, setPicked] = useState<ItemView | null>(null);
  useEsc(open, onClose);
  const slices = useMemo(() => pool.slice(0, 8), [pool]);
  const n = Math.max(1, slices.length);

  useEffect(() => { if (open) { setPicked(null); setAngle(0); setSpinning(false); } }, [open]);

  const spin = () => {
    if (spinning || slices.length === 0) return;
    setSpinning(true);
    setPicked(null);
    const idx = Math.floor(Math.random() * slices.length);
    // Pointer at top (270deg). Land the middle of slice idx under it after 5 full turns.
    const sliceDeg = 360 / n;
    const target = 360 * 5 + (270 - (idx * sliceDeg + sliceDeg / 2));
    setAngle(a => a + target - (a % 360));
    setTimeout(() => { setSpinning(false); setPicked(slices[idx]); playWin(); }, 3600);
  };

  const gradient = slices.map((_, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(', ');

  return (
    <Sheet open={open} onClose={onClose} label="Dialog">
          <div className={`${pad} text-center`}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#A855F7]"><Dices className="w-4 h-4" /> Decision fatigue killer</span>
              <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <h2 className="mt-3 text-[28px] leading-[1.05]">Let the wheel choose</h2>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">Choosing is the hard part. Whatever lands, you only have to start it for five minutes.</p>

            {slices.length === 0 ? (
              <p className="mt-6 rounded-[14px] bg-[var(--surface2)] p-5 text-sm font-medium">No open goals to spin. Add one first.</p>
            ) : (
              <>
                <div className="relative mx-auto mt-6 w-[240px] h-[240px]">
                  <div className="absolute left-1/2 -top-2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[var(--ink)]" />
                  <motion.div
                    className="w-full h-full rounded-full border-4 border-white"
                    style={{ background: `conic-gradient(${gradient})` }}
                    animate={{ rotate: angle }}
                    transition={{ duration: 3.5, ease: [0.12, 0.8, 0.2, 1] }}
                  >
                    {slices.map((s, i) => {
                      const deg = (i + 0.5) * (360 / n);
                      return (
                        <span key={s.id} className="absolute left-1/2 top-1/2 text-[10px] font-semibold text-white origin-left"
                          style={{ transform: `rotate(${deg}deg) translateX(34px)`, width: 84, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.title}
                        </span>
                      );
                    })}
                  </motion.div>
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white shadow flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-[#A855F7]" />
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {picked ? (
                    <motion.div key="picked" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mt-5 rounded-[14px] bg-[var(--accent-soft)] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">The wheel says</p>
                      <p className="mt-1 text-[18px] font-semibold">{picked.title}</p>
                      <div className="mt-3 flex justify-center gap-2">
                        <button type="button" onClick={() => { onPick(picked); onClose(); }} className={primary}><Play className="w-4 h-4 fill-current" /> Start 5 minutes</button>
                        <button type="button" onClick={spin} className={ghost}>Spin again</button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.button key="spin" type="button" onClick={spin} disabled={spinning} whileTap={{ scale: 0.95 }} className={`${primary} mt-5 disabled:opacity-60`}>
                      {spinning ? 'Spinning…' : <><Dices className="w-4 h-4" /> Spin</>}
                    </motion.button>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        </Sheet>
  );
}

/* =============================== 5. Dopamine menu =============================== */
const MENU: Array<{ course: string; sub: string; color: string; items: string[] }> = [
  { course: 'Starters', sub: '2-minute hits, zero guilt', color: '#FFC531', items: ['One favourite song', 'Stretch like a cat', 'Step outside for sky', 'Cold water on wrists', 'Text someone a'] },
  { course: 'Mains', sub: '15-30 minutes, earned', color: '#FF9A4D', items: ['A walk with a podcast', 'One episode, no second', 'Doodle or journal page', 'Cook something simple', 'Call a friend'] },
  { course: 'Sides', sub: 'Pair with boring tasks', color: '#5BB8FF', items: ['Music while cleaning', 'Body double while emailing', 'Snack while filing', 'Fidget during calls'] },
  { course: 'Desserts', sub: 'Rare and special', color: '#EC4899', items: ['Long bath', 'Buy the book', 'A proper day off', 'Game night'] },
];

export function DopamineMenuModal({ open, winsToday, onClose, onClaim }: {
  open: boolean; winsToday: number; onClose: () => void; onClaim: (what: string) => void;
}) {
  const [course, setCourse] = useState(0);
  useEsc(open, onClose);
  const cur = MENU[course];
  const locked = course >= 1 && winsToday === 0;

  return (
    <Sheet open={open} onClose={onClose} label="Dialog">
          <div className={`${pad} `}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#EC4899]"><Gift className="w-4 h-4" /> Dopamine menu</span>
              <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <h2 className="mt-3 text-[28px] leading-[1.05]">Choose a reward on purpose</h2>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">ADHD brains chase stimulation anyway. Picking it deliberately beats doom-scrolling into it. Mains and up unlock after your first win today.</p>

            <div className="mt-4 flex gap-1.5 overflow-x-auto no-scrollbar">
              {MENU.map((m, i) => (
                <button key={m.course} type="button" onClick={() => setCourse(i)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${course === i ? 'text-white' : 'bg-[var(--surface2)] text-[var(--ink2)]'}`}
                  style={course === i ? { background: m.color } : undefined}>
                  {m.course}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs font-bold text-[var(--ink3)]">{cur.sub}</p>

            <motion.div key={course} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="mt-3 grid gap-2 sm:grid-cols-2">
              {cur.items.map((it, i) => (
                <motion.button key={it} type="button" disabled={locked} whileHover={locked ? undefined : { y: -2 }} whileTap={locked ? undefined : { scale: 0.96 }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: i * 0.04 }}
                  onClick={() => { onClaim(it); playPop(); onClose(); }}
                  className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-3 text-left text-sm font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:border-[var(--ink3)]">
                  <span>{it}</span>
                  <ArrowRight className="w-4 h-4 text-[var(--ink3)]" />
                </motion.button>
              ))}
            </motion.div>
            {locked && (
              <p className="mt-3 rounded-[14px] bg-[var(--yellow-soft)] px-3.5 py-2.5 text-xs font-medium text-[#8A5E00] dark:text-[#FFD166]">
                Finish one goal today to unlock {cur.course.toLowerCase()}. Starters are always open.
              </p>
            )}
          </div>
        </Sheet>
  );
}

/* =============================== 6. Transition helper =============================== */
const TRANSITION_STEPS = [
  { title: 'Close the loop', body: 'Write one line: where you stopped and the very next move. Future-you will thank you.', sec: 40, icon: Check },
  { title: 'Reset the body', body: 'Stand up. Shoulders down. Three slow breaths. Sip water.', sec: 30, icon: Coffee },
  { title: 'Open the next door', body: 'Open only what the next task needs. Nothing else. Then start the smallest step.', sec: 30, icon: ArrowRight },
];

export function TransitionModal({ open, from, to, onClose, onDone }: {
  open: boolean; from: ItemView | null; to: ItemView | null; onClose: () => void; onDone: (note: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(TRANSITION_STEPS[0].sec);
  const [note, setNote] = useState('');
  useEsc(open, onClose);

  useEffect(() => { if (open) { setStep(0); setLeft(TRANSITION_STEPS[0].sec); setNote(''); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [open, step]);

  const next = () => {
    if (step < TRANSITION_STEPS.length - 1) { setStep(s => s + 1); setLeft(TRANSITION_STEPS[step + 1].sec); playPop(); }
    else { onDone(note.trim()); playBell(); onClose(); }
  };
  const cur = TRANSITION_STEPS[step];
  const Icon = cur.icon;

  return (
    <Sheet open={open} onClose={onClose} label="Dialog">
          <div className={`${pad} `}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--green)]"><Hourglass className="w-4 h-4" /> Switching gears · {step + 1}/3</span>
              <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[var(--ink2)]">
              <span className="truncate max-w-[40%]">{from ? from.title : 'What you were doing'}</span>
              <ArrowRight className="w-4 h-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate max-w-[40%]">{to ? to.title : 'What comes next'}</span>
            </div>

            <div className="mt-4 flex gap-1.5">
              {TRANSITION_STEPS.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-[var(--green)]' : 'bg-[var(--surface3)]'}`} />)}
            </div>

            <motion.div key={step} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} className="mt-5 rounded-[20px] bg-[var(--surface2)] p-5">
              <div className="flex items-start gap-3">
                <span className="w-11 h-11 shrink-0 rounded-[14px] bg-[var(--green)] text-white flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[18px] font-semibold leading-tight">{cur.title}</p>
                  <p className="mt-1 text-sm font-bold leading-relaxed text-[var(--ink2)]">{cur.body}</p>
                </div>
                <span className="mono text-[22px] font-semibold text-[var(--green)]">{left}</span>
              </div>
              {step === 0 && (
                <input autoFocus value={note} onChange={e => setNote(e.target.value)} placeholder="Stopped at… next move is…" maxLength={200}
                  className="mt-4 w-full rounded-[14px] bg-[var(--surface)] border-2 border-transparent focus:border-[var(--green)]/50 px-4 py-3 text-sm font-medium outline-none" />
              )}
            </motion.div>

            <button type="button" onClick={next} className={`${primary} mt-5 w-full`}>
              {step < 2 ? 'Next step' : <><Check className="w-4 h-4" /> Switched. Begin.</>}
            </button>
          </div>
        </Sheet>
  );
}

/* =============================== 7. Streak freeze =============================== */
export function FreezeModal({ open, tokens, streak, usedToday, onClose, onUse }: {
  open: boolean; tokens: { earned: number; used: number; available: number }; streak: number; usedToday: boolean;
  onClose: () => void; onUse: () => void;
}) {
  useEsc(open, onClose);
  return (
    <Sheet open={open} onClose={onClose} label="Dialog">
          <div className={`${pad} text-center`}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sky-deep)]"><Snowflake className="w-4 h-4" /> Streak freeze</span>
              <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} className="mx-auto mt-5 w-20 h-20 rounded-full bg-[var(--blue-soft)] flex items-center justify-center">
              <Snowflake className="w-10 h-10 text-[var(--sky-deep)]" />
            </motion.div>
            <h2 className="mt-4 text-[28px] leading-[1.05]">Protect today without guilt</h2>
            <p className="mt-1 text-sm font-bold text-[var(--ink2)]">You earn one freeze token for every 7-day best streak (max 5). Using one keeps your {streak}-day flame alive on a day you cannot show up.</p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-[14px] bg-[var(--surface2)] p-3"><p className="mono text-[22px] font-semibold">{tokens.earned}</p><p className="eyebrow">earned</p></div>
              <div className="rounded-[14px] bg-[var(--surface2)] p-3"><p className="mono text-[22px] font-semibold">{tokens.used}</p><p className="eyebrow">used</p></div>
              <div className="rounded-[14px] bg-[var(--blue-soft)] p-3"><p className="mono text-[22px] font-semibold text-[var(--sky-deep)]">{tokens.available}</p><p className="eyebrow">ready</p></div>
            </div>
            {usedToday ? (
              <p className="mt-4 rounded-[14px] bg-[var(--green-soft)] p-3 text-sm font-semibold text-[var(--green)]">Today is already frozen. Rest easy.</p>
            ) : tokens.available > 0 ? (
              <button type="button" onClick={() => { onUse(); playPop(); onClose(); }} className={`${primary} mt-5 w-full`}><Snowflake className="w-4 h-4" /> Use a token for today</button>
            ) : (
              <p className="mt-4 rounded-[14px] bg-[var(--surface2)] p-3 text-xs font-bold text-[var(--ink2)]">No tokens yet. A 7-day streak earns your first. Rest days also protect your flame for free.</p>
            )}
          </div>
        </Sheet>
  );
}

/* =============================== 8. Level-up celebration =============================== */
export function LevelUpOverlay({ level, rank, onClose }: { level: number | null; rank: string; onClose: () => void }) {
  useEffect(() => {
    if (level === null) return;
    const t = setTimeout(onClose, 4200);
    return () => clearTimeout(t);
  }, [level, onClose]);
  return (
    <AnimatePresence>
      {level !== null && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-6" onClick={onClose}>
          <motion.div initial={{ scale: 0.5, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="relative w-full max-w-sm rounded-[20px] bg-[var(--accent)] p-8 text-center text-white overflow-hidden">
            {[...Array(14)].map((_, i) => (
              <motion.span key={i} className="absolute w-2 h-2 rounded-full bg-white/70"
                initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos((i / 14) * Math.PI * 2) * 150, y: Math.sin((i / 14) * Math.PI * 2) * 150, opacity: 0 }}
                transition={{ duration: 1.4, delay: 0.1, ease: 'easeOut' }} style={{ left: '50%', top: '50%' }} />
            ))}
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} className="mx-auto w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
              <Flame className="w-10 h-10" />
            </motion.div>
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-white/90">Level up</p>
            <p className="mono text-[56px] font-semibold leading-none">{level}</p>
            <p className="mt-1 text-[18px] font-semibold">{rank}</p>
            <p className="mt-2 text-sm font-medium text-white/90">Earned from real wins, real focus, real rest. Pip is proud.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* =============================== 9. Pip flies across on a win =============================== */
export function PipFlyby({ trigger }: { trigger: number }) {
  return (
    <AnimatePresence>
      {trigger > 0 && (
        <motion.div key={trigger} initial={{ x: '-20vw', y: 0, opacity: 0 }} animate={{ x: '120vw', y: [-10, -40, -10], opacity: [0, 1, 1, 0] }} transition={{ duration: 2.4, ease: 'easeInOut' }}
          className="pointer-events-none fixed top-24 left-0 z-[65] flex items-center gap-2" aria-hidden>
          <span className="h-[3px] w-24 rounded-full bg-gradient-to-l from-white/0 to-white/80 contrail" />
          <span className="relative w-12 h-12 rounded-full bg-[#1E2F45]">
            <span className="absolute left-2 top-3 w-8 h-7 rounded-t-full rounded-b-xl bg-white" />
            <span className="absolute left-3.5 top-5 w-1.5 h-1.5 rounded-full bg-[#1E2F45]" />
            <span className="absolute left-7 top-5 w-1.5 h-1.5 rounded-full bg-[#1E2F45]" />
            <span className="absolute left-5 top-7 w-2 h-1.5 rounded-sm bg-[#FF9A4D]" />
            <span className="absolute -right-1 top-1 w-5 h-5 rounded-full bg-[#FF5A5F] -rotate-12" />
          </span>
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#2A2018] shadow">Win!</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { Timer as _TimerIcon };
