import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Clock, Info, Play, Sparkles, Wand2 } from 'lucide-react';
import { ItemView } from '../data/adhdData';
import { type PlannerResult } from '../lib/planner';
import { useT, useLang, fmtHourL, translateGame } from '../lib/i18n';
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
  const tr = useT();
  const lang = useLang();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const [showWhy, setShowWhy] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const loadTone = plan.load === 'heavy' ? 'var(--red)' : plan.load === 'steady' ? 'var(--accent)' : 'var(--green)';
  const loadLabel = plan.load === 'heavy' ? 'spLoadHeavy' : plan.load === 'steady' ? 'spLoadSteady' : 'spLoadLight';
  const mins = plan.plannedMin;
  const dur = mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ''}` : `${mins}m`;
  const padNote = padding.learned ? tr.spPlanPadLearn(padding.factor) : tr.spPlanPadDef;
  const describeL = restDay ? tr.spPlanRest
    : plan.tasks.length === 0 ? tr.spPlanEmpty
    : plan.fits ? `${tr.spPlanFits(plan.tasks.length, dur)}${padNote}`
    : `${tr.spPlanFit(plan.tasks.length, dur)}${tr.spPlanOverflow(plan.overflow.length)}${padNote}`;

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={kicker}>{tr.spKicker}</p>
          <h3 className="mt-1.5 text-[20px] leading-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" /> {tr.spTitle}
          </h3>
          <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">{describeL}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="mono rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: `${loadTone}22`, color: loadTone }}>
            {L(loadLabel)} · {Math.round(plan.plannedMin / 6) / 10}h {tr.spOf} {Math.round(plan.capacityMin / 6) / 10}h
          </span>
          <button type="button" onClick={() => setShowWhy(s => !s)} className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
            <Info className="w-3.5 h-3.5" /> {tr.spHow}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showWhy && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-[14px] bg-[var(--surface2)] p-4 text-[12.5px] font-bold leading-relaxed text-[var(--ink2)]">
              <ul className="space-y-1.5">
                <li><b className="text-[var(--ink)]">{tr.spWhy1a}</b> {tr.spWhy1b}</li>
                <li><b className="text-[var(--ink)]">{tr.spWhy2a}</b>{tr.spWhy2b}{plan.curveIsPersonal ? tr.spWhy2Own : tr.spWhy2Def}.</li>
                <li><b className="text-[var(--ink)]">{tr.spWhy3a}</b>{tr.spWhy3b} {padding.learned ? tr.spWhy3Learn(padding.factor, padding.samples) : tr.spWhy3Def}.</li>
                <li><b className="text-[var(--ink)]">{tr.spWhy4a}</b> {tr.spWhy4b}</li>
                <li>{tr.spWhy5}</li>
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Energy curve strip */}
      <div className="mt-4 rounded-[14px] border border-[var(--line)] p-3">
        <div className="flex items-center justify-between">
          <p className="eyebrow">{tr.spCurve}</p>
          <span className="text-[11px] font-bold text-[var(--ink3)]">{plan.curveIsPersonal ? tr.spCurveOwn : tr.spCurveDef}</span>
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
          <span>{lang === 'ru' ? '8' : '8a'}</span><span>{lang === 'ru' ? '11' : '11a'}</span><span>{lang === 'ru' ? '14' : '2p'}</span><span>{lang === 'ru' ? '17' : '5p'}</span><span>{lang === 'ru' ? '21' : '9p'}</span>
        </div>
      </div>

      {/* The plan */}
      {restDay ? (
        <div className="mt-4 rounded-[14px] bg-[var(--blue-soft)] p-5 text-center">
          <p className="text-sm font-semibold text-[var(--blue)]">{tr.spRest}</p>
        </div>
      ) : plan.tasks.length === 0 ? (
        <div className="mt-4 rounded-[14px] bg-[var(--surface2)] p-5 text-center">
          <p className="text-sm font-semibold">{tr.spNothing}</p>
          <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">{tr.spAddGoal}</p>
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
                <span className="mono w-[58px] shrink-0 text-xs font-semibold text-[var(--accent)]">{t.suggestedHour !== null ? fmtHourL(lang, t.suggestedHour) : '–'}</span>
                <IconCircle domain={t.item.domain} isDark={isDark} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.item.title}</p>
                  <p className="text-[11px] font-bold text-[var(--ink3)] truncate">
                    {tr.spRealTime(t.paddedMin, t.reasons.slice(0, 2).map(r => translateGame(tr, r)).join(' · '))}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {t.item.timeEstimateMin > 10 && (
                    <button type="button" onClick={() => onShrink(t.item.id)} title={tr.spShrink} className="w-8 h-8 rounded-full bg-[var(--surface)] text-[#A855F7] hover:bg-[#A855F7] hover:text-white flex items-center justify-center cursor-pointer transition-colors">
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button type="button" onClick={() => onFocus(t.item)} title={tr.focus} className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center cursor-pointer transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                  <button type="button" onClick={() => onComplete(t.item.id)} title={tr.dtDone} className="w-8 h-8 rounded-full bg-[var(--surface)] border-2 border-[var(--green)]/40 text-[var(--green)] hover:bg-[var(--green)] hover:text-white flex items-center justify-center cursor-pointer transition-colors">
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
          <p className="text-xs font-semibold text-[#8A5E00] dark:text-[#FFD166]">{tr.spSetAside(plan.overflow.length)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {plan.overflow.slice(0, 6).map(v => (
              <span key={v.id} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)] py-1 pl-3 pr-1 text-xs font-medium">
                <span className="max-w-[180px] truncate">{v.title}</span>
                <button type="button" onClick={() => onMoveTomorrow(v.id)} title={tr.spMoveTom} className="rounded-full bg-[var(--surface2)] p-1 cursor-pointer hover:bg-[var(--accent)] hover:text-white">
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
            <Clock className="w-4 h-4" /> {tr.spApply}
          </motion.button>
          <button type="button" onClick={onUnslot} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer">
            {tr.spClear}
          </button>
          <span className="text-[11px] font-bold text-[var(--ink3)]">{tr.spSuggest}</span>
        </div>
      )}
    </motion.div>
  );
}
