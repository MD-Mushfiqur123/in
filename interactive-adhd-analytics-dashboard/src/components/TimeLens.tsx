import { motion } from 'framer-motion';
import { Hourglass } from 'lucide-react';
import { timeTruth, type TimeTruthSummary } from '../lib/analytics';
import { SanctuaryItem } from '../data/adhdData';
import { SPRING } from './Motion';

const ratioTone = (r: number) =>
  r >= 2 ? 'text-[var(--orange,#FF9A4D)]' : r >= 1.25 ? 'text-[#E9A800]' : 'text-[var(--green)]';

export function TimeLens({ items }: { items: SanctuaryItem[] }) {
  const t: TimeTruthSummary = timeTruth(items);
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="card p-4 sm:p-5" aria-label="Time estimates versus reality"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Time blindness, made kind</p>
          <h3 className="mt-1 text-[17px] leading-tight">The time lens</h3>
        </div>
        {t.medianRatio !== null && (
          <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">
            <Hourglass className="mr-1 inline h-3 w-3" /> {t.medianRatio}× your guess
          </span>
        )}
      </div>

      <p className="mt-3 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">{t.message}</p>
      {t.suggestion && (
        <p className="mt-2 rounded-[14px] bg-[var(--sky-soft,#EAF3FF)] px-3.5 py-2.5 text-[13px] font-medium leading-snug text-[var(--sky-deep,#2C5FA8)]">{t.suggestion}</p>
      )}

      {t.rows.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {t.rows.map(r => (
            <li key={r.title} className="flex items-center gap-3 rounded-[14px] bg-[var(--surface2)] px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--ink)]">{r.title}</span>
              <span className="mono shrink-0 text-[12px] font-semibold text-[var(--ink3)]">{r.estimate}m → {r.actual}m</span>
              <span className={`mono w-12 shrink-0 text-right text-[12px] font-bold ${ratioTone(r.ratio)}`}>{Math.round(r.ratio * 10) / 10}×</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-[14px] bg-[var(--surface2)] p-4 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
          {t.unknownCount > 0
            ? `${t.unknownCount} finished ${t.unknownCount === 1 ? 'goal has' : 'goals have'} no logged focus time yet. Run the timer inside focus mode next time and the lens will learn.`
            : 'Finish a goal with the focus timer running and the lens will start comparing guesses with reality.'}
        </p>
      )}

      {t.rows.length > 0 && t.unknownCount > 0 && (
        <p className="mt-3 text-[12px] font-bold text-[var(--ink3)]">
          Plus {t.unknownCount} more finished without timer time logged.
        </p>
      )}
    </motion.section>
  );
}
