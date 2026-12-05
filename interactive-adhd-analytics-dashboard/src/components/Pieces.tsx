import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase, Check, ChevronDown, Coffee, Command, Heart, Home, Moon, Palette, Plane,
  Settings, ShieldCheck, Sparkles, Sun, Wind, Zap, type LucideIcon,
} from 'lucide-react';
import { DOMAIN_META, DomainSegment, EnergyLevel } from '../data/adhdData';
import { AnimatedNumber, SPRING, SOFT_SPRING, EXIT } from './Motion';

export const DOMAIN_ICON: Record<DomainSegment, LucideIcon> = {
  Work: Briefcase,
  Creative: Palette,
  'Life Admin': Home,
  'Quick Capture': Zap,
};

export function domainColor(domain: DomainSegment | string | undefined, isDark: boolean) {
  const m = DOMAIN_META[domain as DomainSegment] ?? DOMAIN_META['Quick Capture'];
  return isDark ? m.darkColor : m.color;
}

export function IconCircle({ domain, isDark = false, size = 'md' }: { domain: DomainSegment; isDark?: boolean; size?: 'sm' | 'md' }) {
  const Icon = DOMAIN_ICON[domain];
  const dim = size === 'md' ? 'w-10 h-10' : 'w-7 h-7';
  const ic = size === 'md' ? 'w-[18px] h-[18px]' : 'w-3.5 h-3.5';
  return (
    <span className={`${dim} rounded-full flex items-center justify-center shrink-0 text-white`} style={{ background: domainColor(domain, isDark) }}>
      <Icon className={ic} strokeWidth={2.5} />
    </span>
  );
}

export function EnergyDots({ energy }: { energy: EnergyLevel }) {
  const n = energy === 'High Focus' ? 3 : energy === 'Medium Flow' ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-[3px]" aria-label={energy}>
      {[1, 2, 3].map(i => (
        <span key={i} className="w-[7px] h-[7px] rounded-full transition-all" style={{ background: i <= n ? 'var(--accent)' : 'var(--surface3)' }} />
      ))}
    </span>
  );
}

/** Segmented control: hairline track, the selected segment is a filled pill. */
export function Seg<T extends string>({ options, value, onChange, ariaLabel }: {
  options: Array<{ value: T; label: string }>; value: T; onChange: (v: T) => void; ariaLabel: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex items-center rounded-full bg-[var(--surface2)] p-[3px]">
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`relative h-9 rounded-full px-3.5 text-[13px] cursor-pointer transition-colors ${on ? 'text-[var(--ink)]' : 'text-[var(--ink3)] hover:text-[var(--ink2)]'}`}>
            {on && <motion.span layoutId={`seg-${ariaLabel}`} transition={{ type: 'spring', duration: 0.28, bounce: 0 }} className="absolute inset-0 rounded-full bg-[var(--surface)] border border-[var(--line-strong)]" />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Themed select. The native popup ignores the theme on most platforms, so this renders its
 * own menu in a portal: the page's cascade animations create stacking contexts that would
 * otherwise clip an in-place menu. The menu is positioned against the trigger and flips up
 * when there is no room below. Touch devices keep the native picker, which is better there.
 */
export function Select({ ariaLabel, value, onChange, options, mono }: {
  ariaLabel: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }>; mono?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = options.find(o => o.value === value);

  const place = useCallback(() => {
    const t = triggerRef.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const menuH = listRef.current?.offsetHeight ?? options.length * 33 + 8;
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < menuH + 12 && r.top > menuH + 12;
    setPos({ left: r.left, width: Math.max(r.width, 148), top: up ? r.top - menuH - 6 : r.bottom + 6, up });
  }, [options.length]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); triggerRef.current?.focus({ preventScroll: true }); }
    };
    const onScroll = (e: Event) => { if (!listRef.current?.contains(e.target as Node)) place(); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, [open, pos]);

  const choose = (v: string) => { onChange(v); setOpen(false); triggerRef.current?.focus({ preventScroll: true }); };

  const trigger = (
    <button ref={triggerRef} id={`${id}-trigger`} type="button" role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-haspopup="listbox"
      aria-label={ariaLabel} onClick={() => setOpen(o => !o)}
      className={`inline-flex h-[34px] items-center gap-1 rounded-full border border-[var(--line-strong)] pl-3 pr-2 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-colors hover:border-[var(--ink3)] hover:text-[var(--ink)] focus-visible:border-[var(--accent)] ${open ? 'border-[var(--ink3)] text-[var(--ink)]' : ''} ${mono ? 'mono' : ''}`}>
      {current?.label ?? value}
      <ChevronDown className={`h-3.5 w-3.5 text-[var(--ink3)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </button>
  );

  const menu = createPortal(
    <AnimatePresence>
      {open && pos && (
        <motion.ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-trigger`}
          initial={{ opacity: 0, y: pos.up ? 4 : -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: pos.up ? 4 : -4, scale: 0.98, transition: EXIT }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ position: 'fixed', left: pos.left, top: pos.top, minWidth: pos.width, transformOrigin: pos.up ? 'bottom center' : 'top center' }}
          className="sheet z-[90] max-h-[60vh] overflow-y-auto rounded-[12px] py-1"
          onKeyDown={e => {
            const items = [...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
            const idx = items.indexOf(document.activeElement as HTMLElement);
            if (e.key === 'ArrowDown') { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
            else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.click(); }
            else if (e.key === 'Tab') setOpen(false);
          }}
        >
          {options.map(o => {
            const on = o.value === value;
            return (
              <li key={o.value} role="option" aria-selected={on} tabIndex={-1} onClick={() => choose(o.value)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-[7px] text-[13px] font-medium outline-none transition-colors hover:bg-[var(--surface2)] focus-visible:bg-[var(--surface2)] ${on ? 'text-[var(--ink)]' : 'text-[var(--ink2)]'}`}>
                {o.label}
                {on && <Check className="h-3.5 w-3.5 text-[var(--accent-deep)]" aria-hidden />}
              </li>
            );
          })}
        </motion.ul>
      )}
    </AnimatePresence>,
    document.body,
  );

  return (
    <>
      <label className="select-native relative inline-flex items-center">
        <span className="sr-only">{ariaLabel}</span>
        <select aria-label={ariaLabel} value={value} onChange={e => onChange(e.target.value)}
          className={`h-[34px] w-full appearance-none rounded-full border border-[var(--line-strong)] bg-transparent pl-3 pr-8 text-[13px] font-medium text-[var(--ink2)] outline-none cursor-pointer focus-visible:border-[var(--accent)] ${mono ? 'mono' : ''}`}>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[var(--ink3)]" />
      </label>
      <div className="select-custom relative inline-flex items-center">
        {trigger}
        {menu}
      </div>
    </>
  );
}

/** Filter chip: hairline pill. Selected = ink fill. No colour soup. */
export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium cursor-pointer transition-all active:scale-[0.96] ${
        active ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--line-strong)] text-[var(--ink2)] hover:border-[var(--ink3)] hover:text-[var(--ink)]'}`}>
      {children}
    </button>
  );
}

const CHEERS = [
  'Tiny steps still move the plane forward!',
  'Forgot why you opened this? Look at #1 below.',
  'Done imperfectly beats stuck on perfect.',
  'Drink a sip of water — Pip approves.',
  'Overwhelmed? Hit “Shrink it” on any goal.',
  'Rest is fuel, not laziness.',
];

/* ---------------- Hero header ---------------- */
/*
  Direction: a flat sky panel, the illustration bleeding off the right edge,
  one display headline, one accent. No gradients, no pill soup, no glow.
*/
export function HeroHeader({
  image, greeting, subtitle, remainingCount, remainingMin, todayDone, todayTotal,
  level, rank, craft, restToday, isDark, onToggleDark, onCalm, onBreathe, onCommand, onSettings, onBadges, onAi,
}: {
  image: string; greeting: string; subtitle: string;
  remainingCount: number; remainingMin: number; todayDone: number; todayTotal: number;
  level: number; rank: string; craft: string; restToday: boolean;
  isDark: boolean; onToggleDark: () => void; onCalm: () => void;
  onBreathe: () => void; onCommand: () => void; onSettings: () => void; onBadges: () => void; onAi: () => void;
}) {
  const [cheerIdx, setCheerIdx] = useState<number | null>(null);
  const [hearts, setHearts] = useState<number[]>([]);

  const pct = Math.min(100, todayTotal ? Math.round((todayDone / todayTotal) * 100) : 0);
  const landing = new Date(Date.now() + remainingMin * 60000);
  const landingClock = landing.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const h = Math.floor(remainingMin / 60), m = remainingMin % 60;
  const landingLabel = restToday
    ? 'Rest day. Streak protected.'
    : remainingCount === 0
      ? 'Landed. Nothing left for today.'
      : `Landing in ${h ? `${h}h ` : ''}${m}m, around ${landingClock}`;

  const defaultMsg = restToday
    ? 'Rest day. Your streak is safe while you recharge.'
    : todayDone >= todayTotal && todayTotal > 0
      ? 'Daily goal reached. Anything else is a bonus.'
      : remainingCount === 0
        ? 'Clear skies. Add one small goal whenever you like.'
        : 'Pick one small thing. Tap me if you want a nudge.';

  const pipSays = cheerIdx !== null ? CHEERS[cheerIdx] : defaultMsg;

  const boopPip = () => {
    setCheerIdx(prev => (prev === null ? 0 : (prev + 1) % CHEERS.length));
    const id = Date.now() + Math.random();
    setHearts(prev => [...prev.slice(-4), id]);
    setTimeout(() => setHearts(prev => prev.filter(x => x !== id)), 1100);
  };

  const iconBtn = 'w-10 h-10 rounded-full bg-white/85 text-[#221B16] flex items-center justify-center cursor-pointer transition-colors hover:bg-white';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="relative overflow-hidden rounded-[20px] bg-[var(--sky)] text-[#0F2440]"
    >
      {/* Illustration: bleeds off the right edge; tappable */}
      <div
        onClick={boopPip} role="button" tabIndex={0} aria-label="Tap Pip for a nudge"
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boopPip(); } }}
        className="absolute inset-y-0 right-0 w-full md:w-[52%] cursor-pointer select-none"
      >
        <img src={image} alt="" className="bob absolute inset-0 h-full w-full object-cover object-[78%_42%] md:object-[70%_45%] transition-transform duration-700 hover:scale-[1.02]" />
        {/* On small screens the text overlaps the art, so veil it; on desktop only soften the seam on the left edge */}
        <div className="absolute inset-0 bg-[var(--sky)]/60 md:bg-transparent" />
        <div className="hidden md:block absolute inset-y-0 left-0 w-[34%] bg-gradient-to-r from-[var(--sky)] to-transparent" />
        <AnimatePresence>
          {hearts.map(id => (
            <motion.span key={id} initial={{ opacity: 1, y: 0, scale: 0.6 }} animate={{ opacity: 0, y: -70, scale: 1.1 }} exit={{ opacity: 0 }} transition={{ duration: 1, ease: 'easeOut' }}
              className="pointer-events-none absolute left-[62%] top-[40%] text-[#E8601C]"><Heart className="w-6 h-6 fill-current" /></motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="md:absolute md:right-7 md:top-7 relative z-10 flex items-center justify-end gap-1.5 px-6 pt-5 sm:px-8 md:p-0">
        <button type="button" onClick={onCommand} className={`${iconBtn} w-auto px-3 gap-1.5 text-[12px] font-medium`} title="Quick actions (⌘K)"><Command className="w-3.5 h-3.5" /><span className="hidden sm:inline">K</span></button>
        <button type="button" onClick={onAi} className={iconBtn} title="Pip AI" aria-label="Open Pip AI"><Sparkles className="w-[17px] h-[17px]" /></button>
        <button type="button" onClick={onBreathe} className={iconBtn} title="Breathe (B)"><Wind className="w-[18px] h-[18px]" /></button>
        <button type="button" onClick={onToggleDark} className={iconBtn} title="Theme (T)">{isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}</button>
        <button type="button" onClick={onSettings} className={iconBtn} title="Settings" aria-label="Header settings"><Settings className="w-[17px] h-[17px]" /></button>
      </div>
      <div className="relative grid gap-6 p-5 pt-3 sm:p-6 sm:pt-4 md:grid-cols-[1fr_0.8fr] md:p-7">
        <div className="min-w-0">
          {/* Top row: identity (utilities live top-right on desktop, in a row above on mobile) */}
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={onBadges} className="inline-flex items-center gap-2 rounded-full bg-white/85 pl-1.5 pr-3.5 py-1.5 text-left cursor-pointer transition-colors hover:bg-white">
              <span className="w-8 h-8 rounded-full overflow-hidden" style={{ backgroundImage: `url(${image})`, backgroundSize: '700%', backgroundPosition: '78.5% 33%' }} />
              <span className="text-[13px] font-medium text-[#221B16]">Lv. {level} · {rank} · {craft}</span>
            </button>
          </div>

          {/* Headline: the one big thing on the page */}
          <h1 className="mt-5 text-[clamp(27px,3.8vw,40px)] leading-[1.02] text-[#0F2440]">
            {greeting}
          </h1>
          <p className="mt-2 max-w-[38ch] text-[14px] leading-relaxed text-[#0F2440]/80">{subtitle}</p>

          {/* Pip says */}
          <AnimatePresence mode="wait">
            <motion.button key={pipSays} type="button" onClick={boopPip}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, transition: EXIT }} transition={SPRING}
              className="mt-4 inline-flex max-w-full items-start gap-2.5 rounded-[14px] bg-[#0F2440]/8 px-3.5 py-2 text-left cursor-pointer transition-colors hover:bg-[#0F2440]/12">
              <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F2440]" />
              <span className="text-[13px] leading-snug text-[#0F2440]">{pipSays}</span>
            </motion.button>
          </AnimatePresence>

          {/* Progress: single bar, plane rides it */}
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[13px] font-medium text-[#0F2440]/85">
                <Plane className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" />{landingLabel}
              </p>
              <p className="mono text-[13px] font-medium text-[#0F2440]/85">
                <AnimatedNumber value={todayDone} /> / {todayTotal} today{remainingCount === 0 ? '' : ` · ${remainingCount} to go`}
              </p>
            </div>
            <div className="relative mt-2.5 h-2.5 rounded-full bg-white/45">
              <motion.div className={`h-full rounded-full bg-white ${pct >= 100 ? 'goal-reached' : ''}`} initial={{ width: 0 }} animate={{ width: `${Math.max(pct, pct > 0 ? 6 : 0)}%` }} transition={SOFT_SPRING} />
              <motion.span aria-hidden className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0F2440] text-white"
                initial={{ left: '3%' }} animate={{ left: `${Math.min(97, Math.max(3, pct))}%` }} transition={SOFT_SPRING}>
                <span className="contrail absolute right-full top-1/2 -translate-y-1/2 h-[2px] w-4 rounded-full bg-white/80" />
                <Plane className="h-3 w-3 rotate-45" strokeWidth={2.6} />
              </motion.span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" onClick={onCalm} className="inline-flex items-center gap-2 rounded-full bg-[#0F2440] px-4 py-2.5 text-[13px] font-medium text-white cursor-pointer transition-opacity hover:opacity-90">
                <ShieldCheck className="h-4 w-4" /> Focus on one thing
              </button>
              {restToday && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-2 text-[12px] font-medium text-[#221B16]"><Coffee className="h-3.5 w-3.5" /> Rest day</span>}
            </div>
          </div>
        </div>
        {/* Right column is reserved for the illustration; utilities sit in its top-right corner */}
        <div className="pointer-events-none hidden md:block" aria-hidden />
      </div>
    </motion.section>
  );
}

/* ---------------- Week strip ---------------- */
export function WeekStrip({ selectedDay, onSelectDay, doneByDay, restByDay = {} }: {
  selectedDay: number | null; onSelectDay: (d: number | null) => void;
  doneByDay: Record<number, number>; restByDay?: Record<number, boolean>;
}) {
  const days = Array.from({ length: 7 }, (_, i) => 6 - i);
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <div className="card pop p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-medium text-[var(--ink)]">This week</p>
        <AnimatePresence initial={false}>
          {selectedDay !== null ? (
            <motion.button type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }} transition={{ duration: 0.15 }}
              onClick={() => onSelectDay(null)} className="text-xs font-medium text-[var(--accent-deep)] cursor-pointer hover:underline underline-offset-4">
              ← Back to range
            </motion.button>
          ) : (
            <motion.span key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }} transition={{ duration: 0.15 }} className="text-[12px] text-[var(--ink3)]">
              Tap a day to zoom in
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
        {days.map(d => {
          const date = new Date(Date.now() - d * 86400000);
          const letter = letters[date.getDay()];
          const done = doneByDay[d] ?? 0;
          const rested = !!restByDay[d];
          const active = selectedDay === d;
          const isToday = d === 0;
          return (
            <motion.button key={d} type="button"  whileTap={{ scale: 0.92 }}
              onClick={() => onSelectDay(active ? null : d)}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
              title={`${date.toLocaleDateString([], { weekday: 'long' })} · ${done} done${rested ? ' · Rest day' : ''}`}>
              <span className={`text-[11px] font-medium transition-colors ${active ? 'text-[var(--sky-deep)]' : 'text-[var(--ink3)]'}`}>{letter}</span>
              <span className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[15px] font-semibold transition-all duration-200 ${
                active ? 'bg-[var(--sky)] text-white scale-110'
                : rested ? 'bg-[var(--blue-soft)] text-[var(--blue)] ring-2 ring-[var(--blue)]/30'
                : isToday ? 'bg-[var(--accent-soft)] text-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                : 'bg-[var(--surface2)] text-[var(--ink2)] group-hover:bg-[var(--surface3)]'}`}>
                {date.getDate()}
                {isToday && !active && <span className="absolute -bottom-1 h-[3px] w-[3px] rounded-full bg-[var(--accent)]" />}
              </span>
              <span className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <span key={i} className={`w-[7px] h-[7px] rounded-full transition-all ${i < Math.min(3, done) ? 'bg-[var(--green)]' : rested && i === 0 ? 'bg-[var(--blue)]' : 'bg-[var(--surface3)]'}`} />
                ))}
              </span>
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence>
        {selectedDay !== null && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 rounded-[14px] bg-[var(--sky-soft)] px-4 py-2.5 text-center text-[13px] font-medium text-[var(--sky-deep)] overflow-hidden"
          >
            Focused on {new Date(Date.now() - selectedDay * 86400000).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })} — all views are zoomed to this day
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export type MoodAction = 'quick' | 'calm' | 'nudge' | 'next' | 'focus';
