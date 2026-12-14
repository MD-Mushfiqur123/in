import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight, Check, Maximize2, Mic, Minimize2, Music, Pause, Play,
  Plus, RotateCcw, Volume2, VolumeX, Wand2, X, Coffee, } from 'lucide-react';
import { ItemView, suggestMicroStarters } from '../data/adhdData';
import { playBell, relax, MOOD_LIST, type AmbientMode } from '../lib/sound';
import { SPRING, useVoiceCapture } from './Motion';
import { TreeSvg, type TreeStage } from './FocusGrove';
import { Sheet } from './Sheet';
import { useT, domainLabel, energyLabel, translateMicro, moodLabel } from '../lib/i18n';

const R = 62;
const C = 2 * Math.PI * R;
const PRESETS = [2, 5, 15, 25, 45];
const BELL_EVERY = 25 * 60;

const TIMER_KEY = 'flow-focus-timer';
export type TimerPersist = { itemId: string; mins: number; left: number; logged: number; running: boolean; endAt: number };
export const saveTimerState = (s: TimerPersist | null) => {
  try { if (s) localStorage.setItem(TIMER_KEY, JSON.stringify(s)); else localStorage.removeItem(TIMER_KEY); } catch { /* ignore */ }
};
export const loadTimerState = (): TimerPersist | null => {
  try { return JSON.parse(localStorage.getItem(TIMER_KEY) || 'null'); } catch { return null; }
};

const NUDGES = [
  'fmNudge0', 'fmNudge1', 'fmNudge2', 'fmNudge3', 'fmNudge4',
];

const SOUNDSCAPES: Array<{ id: AmbientMode; label: string; icon: typeof Music }> = [
  { id: 'off', label: 'Quiet', icon: VolumeX },
  ...MOOD_LIST.map(m => ({ id: m.id, label: m.name, icon: Music })),
];

/** Calm mode: one task, visible timer, Web Audio ADHD soundscapes, voice thought parking, and Shrink It. */
export function FocusModal({
  item, hasNext, sound, breaks, bells, presetMins, sessionsToday, onBreak, onClose, onComplete, onNext, onSession, onToggleStep, onShrink, onPark,
}: {
  item: ItemView; hasNext: boolean; sound: boolean; breaks: boolean; bells: boolean; presetMins?: number; sessionsToday: number; onBreak: () => void;
  onClose: () => void; onComplete: (id: string) => void; onNext: () => void;
  onSession: (id: string, minutes: number) => void;
  onToggleStep: (itemId: string, stepId: string) => void;
  onShrink: (id: string, starter: string) => void;
  onPark: (title: string) => void;
}) {
  const initial = presetMins ?? PRESETS.reduce((a, b) => (Math.abs(b - item.timeEstimateMin) < Math.abs(a - item.timeEstimateMin) ? b : a), 15);
  const [mins, setMins] = useState(initial);
  const [left, setLeft] = useState(initial * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [thought, setThought] = useState('');
  const [parked, setParked] = useState<string[]>([]);
  const [scape, setScape] = useState<AmbientMode>('off');
  const [vol, setVol] = useState(0.4);
  const [showShrink, setShowShrink] = useState(false);
  const [breakDue, setBreakDue] = useState(false);
  const [zen, setZen] = useState(false);
  const [nudgeIdx, setNudgeIdx] = useState(0);
  const logged = useRef(0);
  const endAt = useRef(0);
  const celebratedRef = useRef(false);
  const runningRef = useRef(false);
  runningRef.current = running;

  const tr = useT();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const voice = useVoiceCapture(t => setThought(t));

  const total = mins * 60;
  const elapsed = total - left;

  const flush = () => {
    const add = elapsed - logged.current;
    if (add >= 60) {
      const m = Math.floor(add / 60);
      onSession(item.id, m);
      logged.current += m * 60;
    }
  };

  const close = () => { relax.stop(); flush(); onClose(); };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => () => { relax.stop(); }, []);

  useEffect(() => {
    const p = loadTimerState();
    if (!p || p.itemId !== item.id) return;
    setMins(p.mins);
    logged.current = p.logged ?? 0;
    if (p.running) {
      endAt.current = p.endAt;
      setLeft(Math.max(0, Math.round((p.endAt - Date.now()) / 1000)));
      setRunning(true);
    } else {
      setLeft(p.left);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  useEffect(() => {
    const persist = () => {
      if (finished) { saveTimerState(null); return; }
      if (!running && left === total && logged.current === 0) {
        const other = loadTimerState();
        if (other && other.running && other.itemId !== item.id) return;
        saveTimerState(null);
        return;
      }
      saveTimerState({ itemId: item.id, mins, left, logged: logged.current, running, endAt: running ? endAt.current : Date.now() + left * 1000 });
    };
    persist();
    const t = setInterval(persist, 5000);
    const h = () => { if (document.visibilityState === 'hidden') persist(); };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', h);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', h); window.removeEventListener('pagehide', h); persist(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, left, mins, finished, item.id, total]);

  useEffect(() => {
    const h = () => {
      if (document.visibilityState === 'visible' && runningRef.current) {
        setLeft(Math.max(0, Math.round((endAt.current - Date.now()) / 1000)));
      }
    };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);


  useEffect(() => {
    if (!running) return;
    endAt.current = Date.now() + left * 1000;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((endAt.current - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  useEffect(() => {
    if (left === 0 && running) {
      setRunning(false);
      setFinished(true);
      if (breaks) setBreakDue(true);
      flush();
      if (sound) playBell();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, running, breaks]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNudgeIdx(i => (i + 1) % NUDGES.length), 7000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (!running || !bells) return;
    const nextBell = Math.ceil(elapsed / BELL_EVERY) * BELL_EVERY;
    const wait = Math.max(1, (nextBell - elapsed) * 1000);
    const t = setTimeout(() => { if (sound) playBell(); }, wait);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, bells, Math.floor(elapsed / BELL_EVERY)]);

  useEffect(() => {
    if (!running) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [running]);

  useEffect(() => {
    if (!zen) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        setZen(false);
      }
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [zen]);

  useEffect(() => {
    if (finished && !celebratedRef.current) {
      celebratedRef.current = true;
      try {
        confetti({ particleCount: 110, spread: 78, startVelocity: 38, origin: { y: 0.65 },
          colors: ['#E8601C', '#2E9D6B', '#2F6FE4', '#EFB73B'], disableForReducedMotion: true });
      } catch { /* confetti is decoration */ }
    }
    if (!finished) celebratedRef.current = false;
  }, [finished]);

  const selectScape = (m: AmbientMode) => {
    setScape(m);
    if (m === 'off') relax.stop(); else relax.play(m, vol);
  };

  const pick = (m: number) => { flush(); logged.current = 0; setMins(m); setLeft(m * 60); setRunning(false); setFinished(false); setBreakDue(false); };
  const reset = () => { flush(); logged.current = 0; setLeft(mins * 60); setRunning(false); setFinished(false); setBreakDue(false); };
  const more = () => { logged.current = 0; setMins(5); setLeft(5 * 60); setFinished(false); setBreakDue(false); setRunning(true); };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const progress = 1 - left / Math.max(1, total);
  const stage: TreeStage = finished || progress >= 0.67 ? 'mighty' : progress >= 0.34 ? 'young' : 'sprout';

  const TimerRing = ({ big = false }: { big?: boolean }) => (
    <div className={`relative ${big ? 'h-[260px] w-[260px]' : 'h-[150px] w-[150px]'} ${running ? 'breathing' : ''}`}>
      <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
        <circle cx="75" cy="75" r={R} fill="none" stroke="var(--surface3)" strokeWidth="9" />
        <circle cx="75" cy="75" r={R} fill="none" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - progress)} style={{ transition: 'stroke-dashoffset .4s linear' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span key={stage} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING}
          className={big ? 'h-14 w-14' : 'h-9 w-9'}>
          <TreeSvg stage={stage} />
        </motion.span>
        <span className={`mono font-semibold leading-none text-[var(--ink)] ${big ? 'text-[44px]' : 'text-[32px]'}`}>{mm}:{ss}</span>
        <span className="mt-1 eyebrow">{running ? tr.fmFocusing : finished ? tr.fmTime : tr.ready}</span>
      </div>
      {running && (
        <span className="focus-sparks" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
        </span>
      )}
    </div>
  );

  return (
    <>
    <Sheet open onClose={close} label="Focus mode" maxWidth="max-w-3xl">
        <div className="focus-scene p-6 sm:p-9">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow !text-[var(--accent)]">{tr.fmOneThing}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setZen(true)} aria-label={tr.arZen} title={tr.fmZenTitle}
                className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--accent)] cursor-pointer">
                <Maximize2 className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setShowShrink(s => !s)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${showShrink ? 'bg-[#A855F7] text-white' : 'bg-[#A855F7]/15 text-[#A855F7] hover:bg-[#A855F7] hover:text-white'}`}>
                <Wand2 className="w-3.5 h-3.5" /> {tr.fmShrink}
              </button>
              <button type="button" onClick={close} aria-label={tr.arClose} className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <h2 className="mt-4 text-[26px] sm:text-[34px] leading-[1.12] font-semibold tracking-tight text-[var(--ink)]">{item.title}</h2>
          {item.snippet && <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink2)]">{item.snippet}</p>}
          <p className="mono mt-3 text-xs font-bold text-[var(--ink3)]">
            {domainLabel(tr, item.domain)} · {energyLabel(tr, item.energy)} · {tr.fmGuessed(item.timeEstimateMin)}{item.focusMinutesLogged > 0 ? ` · ${tr.fmSoFar(item.focusMinutesLogged)}` : ''}
          </p>

          {showShrink && (
            <div className="fade mt-4 rounded-[14px] bg-[#A855F7]/10 border border-[#A855F7]/25 p-3.5">
              <p className="text-xs font-semibold text-[#A855F7]">{tr.fmDoor}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestMicroStarters(item.title, item.domain).map((st, idx) => (
                  <button key={idx} type="button" onClick={() => { onShrink(item.id, st); pick(5); setShowShrink(false); }}
                    className="rounded-full bg-[var(--surface)] border border-[#A855F7]/30 px-3 py-1.5 text-xs font-medium hover:bg-[#A855F7] hover:text-white cursor-pointer transition-colors">
                    {translateMicro(tr, st)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ADHD Focus Soundscape Bar */}
          <div className="mt-5 rounded-[14px] bg-[var(--surface2)] p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {SOUNDSCAPES.map(s => {
                const Icon = s.icon;
                const on = scape === s.id;
                return (
                  <button key={s.id} type="button" onClick={() => selectScape(s.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${on ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--surface)] text-[var(--ink2)] hover:text-[var(--ink)]'}`}>
                    <Icon className="w-3.5 h-3.5" /> {s.id === 'off' ? tr.fmQuiet : moodLabel(tr, s.label)}
                  </button>
                );
              })}
            </div>
            {scape !== 'off' && (
              <div className="flex items-center gap-2 pr-1">
                <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                <input type="range" min={0.1} max={1} step={0.05} value={vol} aria-label={tr.arScapeVolume}
                  onChange={e => { const v = Number(e.target.value); setVol(v); relax.setVolume(v); }}
                  className="w-24 accent-[var(--accent)] cursor-pointer" />
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {running && (
              <motion.p key={nudgeIdx} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.45 }}
                className="mt-4 text-center text-[13px] font-semibold text-[var(--ink2)]" aria-live="polite">
                {L(NUDGES[nudgeIdx])}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-6 grid gap-8 md:grid-cols-[1fr_230px] items-start">
            <div>
              <p className="eyebrow">{tr.fmBreakDown}</p>
              <div className="mt-3 space-y-2">
                {item.steps.length === 0 && (
                  <p className="rounded-[14px] bg-[var(--surface2)] p-3.5 text-[13px] font-bold text-[var(--ink2)]">{tr.fmNoSteps}</p>
                )}
                {item.steps.map(step => {
                  const done = step.done;
                  return (
                    <motion.button key={step.id} type="button" whileTap={{ scale: 0.98 }} onClick={() => onToggleStep(item.id, step.id)}
                      className={`w-full flex items-center gap-3 rounded-[14px] border p-3.5 text-left text-sm font-medium transition-all cursor-pointer ${done ? 'bg-[var(--green-soft)] border-transparent text-[var(--green)] line-through' : 'border-[var(--line)] hover:border-[var(--ink)]/40 text-[var(--ink)]'}`}>
                      <span className={`w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center ${done ? 'bg-[var(--green)] border-[var(--green)] text-white' : 'border-[var(--surface3)]'}`}>
                        {done && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      </span>
                      {step.text}
                    </motion.button>
                  );
                })}
              </div>

              <form onSubmit={e => { e.preventDefault(); const t = thought.trim(); if (!t) return; onPark(t); setParked(p => [t, ...p]); setThought(''); }} className="mt-6">
                <label className="eyebrow" htmlFor="park">{tr.fmParkQ}</label>
                <div className="mt-2 flex items-center gap-1.5 rounded-full bg-[var(--surface2)] p-1.5 pl-4">
                  <input id="park" value={thought} onChange={e => setThought(e.target.value)} placeholder={tr.fmParkPh} maxLength={160}
                    className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none placeholder:text-[var(--ink3)]" />
                  {voice.supported && (
                    <button type="button" onClick={voice.toggle} aria-label={voice.listening ? 'Stop voice' : 'Speak thought'}
                      className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-all ${voice.listening ? 'bg-[var(--red)] text-white mic-pulse' : 'bg-[var(--surface)] text-[var(--ink2)] hover:text-[var(--accent)]'}`}>
                      <Mic className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button type="submit" disabled={!thought.trim()} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--ink)] text-[var(--bg)] px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                    <Plus className="w-3.5 h-3.5" /> {tr.fmPark}
                  </button>
                </div>
                {voice.error && !voice.listening && (
                  <p className="fade mt-2 rounded-full bg-[var(--red-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--red)]">{voice.error}</p>
                )}
                {parked.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parked.map((p, i) => (
                      <span key={i} className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">{tr.fmSaved(p)}</span>
                    ))}
                  </div>
                )}
              </form>
            </div>

            <div className="flex flex-col items-center rounded-[20px] bg-[var(--surface2)] p-5">
              <div className="flex rounded-full bg-[var(--surface)] p-1 border border-[var(--line)]">
                {PRESETS.map(m => (
                  <button key={m} type="button" onClick={() => pick(m)} aria-pressed={mins === m}
                    className={`mono px-2.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${mins === m ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--ink2)]'}`}>{m}m</button>
                ))}
              </div>

              <div className="mt-5 flex justify-center"><TimerRing /></div>

              {finished && (
                <div className="fade mt-3 rounded-[14px] bg-[var(--accent-soft)] px-3 py-2.5 text-center">
                  <p className="text-xs font-medium text-[var(--accent)]">{tr.fmTimeUp}</p>
                  <p className="mt-1 text-[11px] font-bold text-[var(--ink3)]">
                    {mins >= 30 ? `🌱 ${tr.fmTreeDone}` : `🌱 ${tr.fmTreeMore(30 - (mins % 30))}`}
                  </p>
                  {breakDue && breaks && (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                      <button type="button" onClick={() => { relax.stop(); flush(); onBreak(); onClose(); }} className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent)] px-3 text-[12px] font-semibold text-white cursor-pointer hover:opacity-90">
                        <Coffee className="w-3.5 h-3.5" /> {tr.fmBreather}
                      </button>
                      <button type="button" onClick={() => setBreakDue(false)} className="h-8 rounded-full px-2.5 text-[12px] font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">{tr.fmSkipBreak}</button>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-center gap-2">
                <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => setRunning(r => !r)} disabled={finished}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] text-white px-5 py-2.5 text-sm font-semibold cursor-pointer transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed">
                  {running ? <><Pause className="w-4 h-4" /> {tr.pause}</> : <><Play className="w-4 h-4 fill-current" /> {tr.fmStart}</>}
                </motion.button>
                <button type="button" onClick={reset} aria-label={tr.arResetTimer} className="w-10 h-10 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink2)] cursor-pointer">
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-center text-[11px] font-bold leading-relaxed text-[var(--ink3)]">
                {sessionsToday > 0 && <span className="mb-1 block text-[var(--ink2)]">{tr.fmSessions(sessionsToday)}</span>}
                {tr.fmSavedNote}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
            <button type="button" onClick={() => { relax.stop(); flush(); onNext(); }} disabled={!hasNext}
              className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              {tr.fmSkipNext} <ArrowRight className="w-4 h-4" />
            </button>
            {finished && (
              <button type="button" onClick={more} className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] px-4 py-3 text-sm font-medium text-[var(--ink2)] hover:bg-[var(--surface2)] cursor-pointer">
                {tr.fmMore}
              </button>
            )}
            <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => { relax.stop(); flush(); onComplete(item.id); onClose(); }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--green)] text-white px-6 py-3 text-sm font-semibold cursor-pointer hover:opacity-90">
              <Check className="w-4 h-4" strokeWidth={3} /> {tr.fmDone}
            </motion.button>
          </div>
        </div>
    </Sheet>
    <AnimatePresence>
      {zen && (
        <motion.div key="zen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-[var(--bg)] px-6 text-center">
          <button type="button" onClick={() => setZen(false)} aria-label={tr.arExitZen} title={tr.arExitZen}
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            <Minimize2 className="h-4 w-4" />
          </button>
          <p className="eyebrow !text-[var(--accent)]">{domainLabel(tr, item.domain)} · {tr.fmZen}</p>
          <h2 className="max-w-xl text-[22px] font-semibold leading-snug tracking-tight text-[var(--ink)] sm:text-[28px]">{item.title}</h2>
          <TimerRing big />
          <div className="flex items-center gap-3">
            <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => setRunning(r => !r)} disabled={finished}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3.5 text-[15px] font-semibold text-white cursor-pointer transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed">
              {running ? <><Pause className="h-5 w-5" /> {tr.pause}</> : <><Play className="h-5 w-5 fill-current" /> {finished ? tr.done : tr.fmStart}</>}
            </motion.button>
            <button type="button" onClick={reset} aria-label={tr.arResetTimer}
              className="h-12 w-12 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink2)] cursor-pointer">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
          <AnimatePresence mode="wait">
            {running && (
              <motion.p key={nudgeIdx} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.45 }}
                className="text-[14px] font-semibold text-[var(--ink2)]" aria-live="polite">
                {L(NUDGES[nudgeIdx])}
              </motion.p>
            )}
          </AnimatePresence>
          <p className="text-[11px] font-bold text-[var(--ink3)]">{tr.fmZenNote}</p>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
