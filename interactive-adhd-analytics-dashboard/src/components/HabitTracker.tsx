import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Flame, Snowflake, Trophy } from 'lucide-react';
import { ActivityEvent, Anchor, startOfDay } from '../data/adhdData';
import { habitStats, type HabitStat } from '../lib/analytics';
import { SPRING } from './Motion';

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const kicker = 'eyebrow';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function WeekDots({ stat, color }: { stat: HabitStat; color: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {stat.weekDone.map((on, i) => (
        <span key={i} title={DAY_LETTERS[i]}
          className={`h-2.5 w-2.5 rounded-full transition-colors ${on ? '' : 'bg-[var(--surface3)]'}`}
          style={on ? { background: color } : undefined} />
      ))}
    </span>
  );
}

function MonthGrid({ stat, color }: { stat: HabitStat; color: string }) {
  return (
    <div className="mt-3 grid grid-cols-10 gap-1.5">
      {stat.last30.map(cell => (
        <span key={cell.day} title={new Date(cell.day).toLocaleDateString([], { month: 'short', day: 'numeric' })}
          className="flex aspect-square items-center justify-center rounded-[6px]"
          style={cell.done
            ? { background: color }
            : cell.frozen
              ? { background: 'var(--blue-soft)' }
              : { background: 'var(--surface3)' }}>
          {cell.frozen && <Snowflake className="h-2.5 w-2.5 text-[var(--blue)]" />}
        </span>
      ))}
    </div>
  );
}

export function HabitTracker({ anchors, events, now, tokens, onToggle, onFreeze, onTarget }: {
  anchors: Anchor[];
  events: ActivityEvent[];
  now: number;
  tokens: number;
  onToggle: (id: string) => void;
  onFreeze: (id: string) => void;
  onTarget: (id: string, target: number) => void;
}) {
  const active = anchors.filter(a => !a.archived);
  const { byRef } = habitStats(events, active, now);
  const [open, setOpen] = useState<string | null>(null);
  const today = startOfDay(now);
  const weekChecks = active.reduce((sum, a) => sum + (byRef[a.id]?.weekCount ?? 0), 0);
  const weekTargets = active.reduce((sum, a) => sum + (byRef[a.id]?.target ?? 7), 0);
  const living = active.filter(a => (byRef[a.id]?.current ?? 0) > 0).length;

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={kicker}>Habit garden</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">Anchors with roots</h3>
          <p className="mt-1 text-[13px] text-[var(--ink3)]">Streaks, weekly goals, and freeze tokens that protect a missed day.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">{weekChecks}/{weekTargets} this week</span>
          <span className="mono flex items-center gap-1 rounded-full bg-[var(--blue-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--blue)]" title="Streak freeze tokens">
            <Snowflake className="h-3 w-3" /> {tokens}
          </span>
        </div>
      </div>

      {active.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { label: 'habits alive', value: living },
            { label: 'check-ins this week', value: weekChecks },
            { label: 'best current streak', value: Math.max(0, ...active.map(a => byRef[a.id]?.current ?? 0)) },
          ].map(s => (
            <span key={s.label} className="rounded-full bg-[var(--surface2)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink2)]">
              <b className="text-[var(--ink)]">{s.value}</b> {s.label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-2">
        {active.length === 0 && (
          <p className="rounded-[14px] bg-[var(--surface2)] p-4 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
            Add a daily anchor above and its streak, weekly goal, and 30-day garden will grow here.
          </p>
        )}
        {active.map(a => {
          const stat = byRef[a.id];
          if (!stat) return null;
          const doneToday = stat.last30[29]?.day === today && stat.last30[29].done;
          const expanded = open === a.id;
          const hitTarget = stat.weekCount >= stat.target;
          return (
            <div key={a.id} className="rounded-[16px] bg-[var(--surface2)]">
              <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: a.color }} />
                <span className={`min-w-0 flex-1 truncate text-sm font-medium transition-all ${doneToday ? 'line-through text-[var(--ink2)]' : ''}`}>{a.title}</span>
                {stat.current > 0 && (
                  <span className="mono flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[var(--orange,#FF9A4D)]">
                    <Flame className="h-3.5 w-3.5" /> {stat.current}d
                  </span>
                )}
                <span className={`mono shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${hitTarget ? 'bg-[var(--green-soft,#E7F5E4)] text-[var(--green)]' : 'bg-[var(--surface3)] text-[var(--ink3)]'}`}>
                  {stat.weekCount}/{stat.target}
                </span>
                <WeekDots stat={stat} color={a.color} />
                {doneToday ? (
                  <span className="shrink-0 text-[11px] font-semibold text-[var(--green)]">done</span>
                ) : (
                  <button type="button" onClick={() => onToggle(a.id)}
                    className="shrink-0 rounded-full bg-[var(--surface)] px-3 py-1 text-[12px] font-semibold text-[var(--ink2)] border border-[var(--line)] cursor-pointer hover:border-[var(--accent)] hover:text-[var(--ink)] transition-all">
                    check in
                  </button>
                )}
                <button type="button" onClick={() => setOpen(expanded ? null : a.id)} aria-expanded={expanded} aria-label={`Details for ${a.title}`}
                  className="shrink-0 text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer transition-colors">
                  <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {expanded && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={SPRING} className="overflow-hidden">
                  <div className="border-t border-[var(--line)] px-4 py-3">
                    <MonthGrid stat={stat} color={a.color} />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[var(--ink2)]">
                        <span className="mono flex items-center gap-1"><Trophy className="h-3.5 w-3.5 text-[#FFC531]" /> best {stat.best}d</span>
                        <span className="mono">{stat.total} total check-ins</span>
                        <span className="mono flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-[#FF9A4D]" /> {stat.current}d now</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label htmlFor={`target-${a.id}`} className="text-[12px] font-medium text-[var(--ink2)]">weekly goal</label>
                        <select id={`target-${a.id}`} value={stat.target} onChange={e => onTarget(a.id, Number(e.target.value))}
                          className="rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--ink)] outline-none cursor-pointer">
                          {[1, 2, 3, 4, 5, 6, 7].map(n => <option key={n} value={n}>{n}× / week</option>)}
                        </select>
                        <button type="button" onClick={() => onFreeze(a.id)} disabled={tokens < 1 || stat.last30[28]?.frozen}
                          title="Spend a freeze token to protect yesterday's missed day"
                          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all ${tokens > 0
                            ? 'bg-[var(--blue-soft)] text-[var(--blue)] cursor-pointer hover:opacity-80'
                            : 'bg-[var(--surface3)] text-[var(--ink3)] cursor-not-allowed'}`}>
                          <Snowflake className="h-3.5 w-3.5" /> Freeze
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] font-bold text-[var(--ink3)]">
                      Freeze tokens are earned every 7-day win streak. A freeze covers one missed day without breaking the flame.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
      </div>

      {active.length > 0 && (
        <div className="mt-4 border-t border-[var(--line)] pt-3 text-[12px] font-bold text-[var(--ink3)]">
          Weekly rhythm: {weekChecks} of {weekTargets} check-ins · {weekTargets > 0 ? Math.round((weekChecks / weekTargets) * 100) : 0}% · rest days and freezes keep streaks kind.
        </div>
      )}
    </motion.section>
  );
}

export { primary };
