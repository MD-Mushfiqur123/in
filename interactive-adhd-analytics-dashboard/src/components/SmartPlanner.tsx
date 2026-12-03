import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Clock, Info, Play, Sparkles, Wand2 } from 'lucide-react';
import { ItemView } from '../data/adhdData';
import { describePlan, type PlannerResult } from '../lib/planner';
import { fmtHour } from '../lib/analytics';
import { IconCircle } from './Pieces';
import { SPRING } from './Motion';

const kicker = 'eyebrow';

export function SmartPlanner({ plan, padding, restDay, isDark, onApply, onUnslot, onFocus, onComplete, onShrink, onMoveTomorrow }: {
  plan: PlannerResult;
  padding: { factor: number; learned: boolean; samples: number };
  restDay: boolean;
  isDark: boolean;
  onApply: () => void;
  onUnslot: () => void;
  onFocus: (item: ItemView) => void;
  onComplete: (id: string) => void;
  onShrink: (id: string) => void;
  onMoveTomorrow: (id: string) => void;
}) {
  const [showWhy, setShowWhy] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const loadTone = plan.load === 'heavy' ? 'var(--red)' : plan.load === 'steady' ? 'var(--accent)' : 'var(--green)';
  const loadLabel = plan.load === 'heavy' ? 'Full day' : plan.load === 'steady' ? 'Steady day' : 'Light day';

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={kicker}>Smart plan for today</p>
          <h3 className="mt-1.5 text-[20px] leading-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" /> A day that actually fits
          </h3>
          <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">{describePlan(plan, padding, restDay)}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="mono rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: `${loadTone}22`, color: loadTone }}>
            {loadLabel} · {Math.round(plan.plannedMin / 6) / 10}h of {Math.round(plan.capacityMin / 6) / 10}h
          </span>
          <button type="button" onClick={() => setShowWhy(s => !s)} className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
            <Info className="w-3.5 h-3.5" /> How this is decided
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showWhy && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-[14px] bg-[var(--surface2)] p-4 text-[12.5px] font-bold leading-relaxed text-[var(--ink2)]">
              <ul className="space-y-1.5">
                <li><b className="text-[var(--ink)]">Priority</b> comes from overdue, due today, routine, staleness, and how quick a win is.</li>
                <li><b className="text-[var(--ink)]">Energy match</b>: hard goals go to your strong hours, easy ones fill the dips{plan.curveIsPersonal ? ' (from your own history)' : ' (a sensible default until there is history)'}.</li>
                <li><b className="text-[var(--ink)]">Realistic time</b>: every estimate is padded {padding.learned ? `×${padding.factor.toFixed(1)}, learned from ${padding.samples} finished goals` : '×1.5 by default'}.</li>
                <li><b className="text-[var(--ink)]">Capacity</b>: about 5 focused hours, shrunk on low-energy and rest days and by what is already done.</li>
                <li>Anything that does not fit is set aside, not crammed in.</li>
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Energy curve strip */}
      <div className="mt-4 rounded-[14px] border border-[var(--line)] p-3">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Your energy curve</p>
          <span className="text-[11px] font-bold text-[var(--ink3)]">{plan.curveIsPersonal ? 'from your wins' : 'default · learns as you go'}</span>
        </div>
        <div className="mt-2 flex items-end gap-[3px] h-12">
          {plan.curve.map(p => (
            <div key={p.hour} className="flex-1 flex flex-col items-center justify-end h-full" title={`${p.label}: ${p.level === 3 ? 'strong' : p.level === 2 ? 'steady' : 'low'} energy`}>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(p.level / 3) * 100}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 20, delay: p.hour * 0.01 }}
                className="w-full rounded-md"
                style={{
                  background: p.level === 3 ? 'var(--accent)' : p.level === 2 ? 'var(--blue)' : 'var(--surface3)',
                  opacity: highlight === p.hour ? 1 : 0.8,
                  outline: highlight === p.hour ? '2px solid var(--ink)' : 'none',
                }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[9.5px] font-bold text-[var(--ink3)]">
          <span>8a</span><span>11a</span><span>2p</span><span>5p</span><span>9p</span>
        </div>
      </div>

      {/* The plan */}
      {restDay ? (
        <div className="mt-4 rounded-[14px] bg-[var(--blue-soft)] p-5 text-center">
          <p className="text-sm font-semibold text-[var(--blue)]">Rest day. The plan is to rest.</p>
        </div>
      ) : plan.tasks.length === 0 ? (
        <div className="mt-4 rounded-[14px] bg-[var(--surface2)] p-5 text-center">
          <p className="text-sm font-semibold">Nothing to plan yet.</p>
          <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">Add a goal and the planner will find it a home.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-1.5">
          <AnimatePresence initial={false}>
            {plan.tasks.map((t, i) => (
              <motion.div
                key={t.item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ ...SPRING, delay: i * 0.04 }}
                onMouseEnter={() => t.suggestedHour !== null && setHighlight(t.suggestedHour)}
                onMouseLeave={() => setHighlight(null)}
                className="flex items-center gap-3 rounded-[14px] bg-[var(--surface2)] px-3 py-2.5"
              >
                <span className="mono w-[58px] shrink-0 text-xs font-semibold text-[var(--accent)]">{t.suggestedHour !== null ? fmtHour(t.suggestedHour) : '–'}</span>
                <IconCircle domain={t.item.domain} isDark={isDark} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.item.title}</p>
                  <p className="text-[11px] font-bold text-[var(--ink3)] truncate">
                    ~{t.paddedMin}m real time{t.reasons.length ? ` · ${t.reasons.slice(0, 2).join(' · ')}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {t.item.timeEstimateMin > 10 && (
                    <button type="button" onClick={() => onShrink(t.item.id)} title="Shrink it" className="w-8 h-8 rounded-full bg-[var(--surface)] text-[#A855F7] hover:bg-[#A855F7] hover:text-white flex items-center justify-center cursor-pointer transition-colors">
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button type="button" onClick={() => onFocus(t.item)} title="Focus" className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center cursor-pointer transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                  <button type="button" onClick={() => onComplete(t.item.id)} title="Done" className="w-8 h-8 rounded-full bg-[var(--surface)] border-2 border-[var(--green)]/40 text-[var(--green)] hover:bg-[var(--green)] hover:text-white flex items-center justify-center cursor-pointer transition-colors">
                    <Check className="w-4 h-4" strokeWidth={3} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Set aside */}
      {!restDay && plan.overflow.length > 0 && (
        <div className="mt-4 rounded-[14px] bg-[var(--yellow-soft)] border border-[var(--yellow)]/40 p-3.5">
          <p className="text-xs font-semibold text-[#8A5E00] dark:text-[#FFD166]">Set aside so today stays doable ({plan.overflow.length})</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {plan.overflow.slice(0, 6).map(v => (
              <span key={v.id} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)] py-1 pl-3 pr-1 text-xs font-medium">
                <span className="max-w-[180px] truncate">{v.title}</span>
                <button type="button" onClick={() => onMoveTomorrow(v.id)} title="Move to tomorrow" className="rounded-full bg-[var(--surface2)] p-1 cursor-pointer hover:bg-[var(--accent)] hover:text-white">
                  <ArrowRight className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      {!restDay && plan.tasks.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={onApply}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] text-[var(--bg)] px-4 py-2.5 text-[13px] font-semibold cursor-pointer hover:opacity-90">
            <Clock className="w-4 h-4" /> Put this plan on my timeline
          </motion.button>
          <button type="button" onClick={onUnslot} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            Clear time slots
          </button>
          <span className="text-[11px] font-bold text-[var(--ink3)]">Always a suggestion. You stay in charge.</span>
        </div>
      )}
    </motion.div>
  );
}
