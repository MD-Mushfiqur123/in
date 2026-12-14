import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Coffee, Droplets, Footprints, Moon, Target, Timer, type LucideIcon } from 'lucide-react';
import { CalendarCell, DAY, HEALTH_DEFAULTS, startOfDay } from '../data/adhdData';
import { SPRING, AnimatedNumber } from './Motion';
import { useLang, useT, localeOf } from '../lib/i18n';
import type { Lang } from '../lib/i18n';

const kicker = 'eyebrow';
const WEEKDAYS = ['chSun', 'chMon', 'chTue', 'chWed', 'chThu', 'chFri', 'chSat'];

const fmtDayLong = (d: number, lang: Lang = 'en') => new Date(d).toLocaleDateString(localeOf(lang), { weekday: 'long', month: 'long', day: 'numeric' });

/* ============================ Calendar ============================ */
export function CalendarPanel({ weeks, monthLabel, onPrev, onNext, onToday, canToday, selected, onSelect, now, onAddForDay }: {
  weeks: CalendarCell[][]; monthLabel: string; onPrev: () => void; onNext: () => void;
  onToday: () => void; canToday: boolean; selected: number | null; onSelect: (d: number | null) => void; now: number;
  onAddForDay: (day: number) => void;
}) {
  const tr = useT();
  const lang = useLang();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const details = selected !== null ? weeks.flat().find(c => c.day === selected) ?? null : null;
  const future = details ? details.day > startOfDay(now) : false;

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={kicker}>{tr.calKicker}</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">{monthLabel}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onPrev} aria-label={tr.arPrevMonth} className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={onToday} disabled={!canToday} className="rounded-full bg-[var(--surface2)] px-3.5 h-9 text-xs font-semibold text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            {tr.today}
          </button>
          <button type="button" onClick={onNext} aria-label={tr.arNextMonth} className="w-9 h-9 rounded-full bg-[var(--surface2)] flex items-center justify-center text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAYS.map(w => <span key={w} className={`pb-1 text-center text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink3)]`}>{L(w)}</span>)}
        {weeks.flat().map(c => {
          const isSel = selected === c.day;
          const futureCell = c.day > startOfDay(now);
          return (
            <motion.button
              key={c.day}
              type="button"
              whileHover={futureCell ? undefined : { y: -2 }}
              whileTap={futureCell ? undefined : { scale: 0.94 }}
              onClick={() => onSelect(isSel ? null : c.day)}
              aria-label={`${fmtDayLong(c.day, lang)}: ${c.wins} wins${c.rest ? ', rest day' : ''}${c.scheduled ? `, ${c.scheduled} scheduled` : ''}`}
              className={`relative flex flex-col items-center justify-start rounded-[14px] border p-1.5 sm:p-2 h-[58px] sm:h-[68px] transition-colors cursor-pointer ${
                isSel ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : c.isToday ? 'border-[var(--accent)]/50 bg-[var(--surface2)]'
                : futureCell ? 'border-transparent bg-transparent cursor-default'
                : c.inMonth ? 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink3)]/60'
                : 'border-transparent bg-[var(--surface2)]/40 opacity-60'
              }`}
            >
              <span className={`mono text-[13px] font-semibold leading-none ${c.isToday ? 'text-[var(--accent)]' : c.inMonth ? 'text-[var(--ink)]' : 'text-[var(--ink3)]'}`}>
                {new Date(c.day).getDate()}
              </span>
              <span className="mt-auto flex items-center gap-1">
                {c.rest ? (
                  <Coffee className="w-3.5 h-3.5 text-[var(--blue)]" />
                ) : c.wins > 0 ? (
                  <span className="flex items-center gap-0.5 rounded-full bg-[var(--green-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--green)]">
                    <Check className="w-2.5 h-2.5" strokeWidth={4} />{c.wins}
                  </span>
                ) : null}
                {c.scheduled > 0 && !futureCell && <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />}
                {futureCell && c.scheduled > 0 && <span className="mono text-[10px] font-semibold text-[var(--accent)]">{c.scheduled}</span>}
              </span>
              {c.hasHealth && (
                <span className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--sky)]" title={tr.calHealthLogged} />
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-[var(--ink3)]">
        <span className="inline-flex items-center gap-1.5"><span className="flex items-center rounded-full bg-[var(--green-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--green)]"><Check className="w-2.5 h-2.5" strokeWidth={4} />3</span> {tr.calWins}</span>
        <span className="inline-flex items-center gap-1.5"><Coffee className="w-3.5 h-3.5 text-[var(--blue)]" /> {tr.calRestDay}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" /> {tr.calDue}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[var(--sky)]" /> {tr.calHealthLogged}</span>
      </div>

      <AnimatePresence>
        {details && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <DayDetail cell={details} future={future} now={now} onAdd={onAddForDay} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Stat({ icon: Icon, value, suffix, label, color, target }: { icon: LucideIcon; value: number | null; suffix: string; label: string; color: string; target?: number }) {
  const tr = useT();
  const pct = target && value !== null ? Math.min(100, Math.round((value / target) * 100)) : null;
  return (
    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
      <div className="flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" style={{ color }} />
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink3)]">{label}</span>
      </div>
      {value === null ? <p className="mt-1 text-sm text-[var(--ink2)]">{tr.hpNotLogged}</p> : (
        <p className="mono mt-1 text-[18px] font-semibold leading-none">
          <AnimatedNumber value={value} decimals={value % 1 !== 0 ? 1 : 0} />{suffix}
        </p>
      )}
      {pct !== null && (
        <div className="mt-2 h-1.5 rounded-full bg-[var(--surface3)] overflow-hidden">
          <motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${pct}%` }} style={{ background: color }} />
        </div>
      )}
    </div>
  );
}

function DayDetail({ cell, future, now, onAdd }: { cell: CalendarCell; future: boolean; now: number; onAdd: (d: number) => void }) {
  const tr = useT();
  const lang = useLang();
  const diff = Math.round((startOfDay(cell.day) - startOfDay(now)) / DAY);
  const rel = tr.calRel(diff);
  return (
    <div className="mt-4 rounded-[14px] border border-[var(--line)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[15px] font-semibold">{fmtDayLong(cell.day, lang)}</p>
          <p className="text-xs font-bold text-[var(--ink3)]">{rel}{cell.rest ? ` · ${tr.calRestDay}` : ''}</p>
        </div>
        <button type="button" onClick={() => onAdd(cell.day)} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer hover:opacity-90">
          <Target className="w-3.5 h-3.5" /> {tr.calPlan}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <Stat icon={Check} value={cell.wins} suffix="" label={tr.calWinsL} color="var(--green)" />
        <Stat icon={Timer} value={Math.round((cell.focusMin / 60) * 10) / 10} suffix="h" label={tr.calFocusL} color="var(--blue)" />
        <Stat icon={Target} value={cell.scheduled} suffix="" label={tr.calDueL} color="var(--accent)" />
        {future ? (
          <div className="col-span-2 sm:col-span-1 lg:col-span-3 rounded-[14px] bg-[var(--surface2)] p-3 text-xs font-bold text-[var(--ink2)] flex items-center">
            {tr.calFuture}
          </div>
        ) : cell.hasHealth ? (
          <>
            <Stat icon={Droplets} value={cell.water} suffix="" label={tr.hpWater} color="var(--sky-deep)" target={HEALTH_DEFAULTS.waterGoal} />
            <Stat icon={Moon} value={cell.sleepHours} suffix="h" label={tr.hpSleep} color="#A855F7" target={HEALTH_DEFAULTS.sleepGoalHours} />
            <Stat icon={Footprints} value={cell.moveMin} suffix="m" label={tr.calMoveL} color="#2BB673" target={HEALTH_DEFAULTS.moveGoalMin} />
          </>
        ) : (
          <div className="col-span-2 sm:col-span-1 lg:col-span-3 rounded-[14px] bg-[var(--surface2)] p-3 text-xs font-bold text-[var(--ink2)] flex items-center">
            {tr.calNoHealth}
          </div>
        )}
      </div>
    </div>
  );
}
