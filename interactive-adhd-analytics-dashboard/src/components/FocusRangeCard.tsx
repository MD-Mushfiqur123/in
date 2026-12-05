import { useState } from 'react';
import { motion } from 'framer-motion';
import { ActivityEvent } from '../data/adhdData';
import { focusRange, type FocusRangeMode } from '../lib/insights';
import { AnimatedNumber, SPRING } from './Motion';
import { useT, useLang } from '../lib/i18n';

const MODES: Array<{ id: FocusRangeMode; label: string }> = [
  { id: 'day', label: 'frDay' },
  { id: 'week', label: 'frWeek' },
  { id: 'month', label: 'frMonth' },
  { id: 'year', label: 'frYear' },
];

const TITLES: Record<FocusRangeMode, string> = {
  day: 'frTDay',
  week: 'frTWeek',
  month: 'frTMonth',
  year: 'frTYear',
};

const slimHour = (label: string) => label.replace(' AM', 'a').replace(' PM', 'p');

export function FocusRangeCard({ events, now }: { events: ActivityEvent[]; now: number }) {
  const [mode, setMode] = useState<FocusRangeMode>('month');
  const tr = useT();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const r = focusRange(events, now, mode, useLang());
  const max = Math.max(30, ...r.bars.map(b => b.min));
  const h = Math.floor(r.totalMin / 60);
  const m = r.totalMin % 60;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="card p-5" aria-label="Focus analytics by range"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow !text-[var(--accent)]">{tr.frKicker}</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{L(TITLES[mode])}</h3>
        </div>
        <div className="flex rounded-full bg-[var(--surface2)] p-1">
          {MODES.map(mo => (
            <button
              key={mo.id} type="button" onClick={() => setMode(mo.id)}
              className={`relative rounded-full px-3.5 py-1 text-[12px] font-semibold cursor-pointer transition-colors ${mode === mo.id ? 'text-[var(--bg)]' : 'text-[var(--ink2)] hover:text-[var(--ink)]'}`}
            >
              {mode === mo.id && (
                <motion.span layoutId="focus-range-pill" transition={{ type: 'spring', duration: 0.32, bounce: 0.14 }} className="absolute inset-0 rounded-full bg-[var(--ink)]" />
              )}
              <span className="relative z-10">{L(mo.label)}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="display mono mt-4 text-[32px] font-extrabold leading-none text-[var(--ink)]">
        <AnimatedNumber value={h} suffix=" h" /> <AnimatedNumber value={m} suffix=" m" />
      </p>
      <p className="mt-1.5 min-h-[16px] text-[12px] font-bold text-[var(--ink3)]">
        {r.best ? tr.frStrongest(r.best) : tr.frEmpty}
      </p>

      <div className="mt-3 flex h-[120px] items-end gap-[3px]">
        {r.bars.map((b, i) => {
          const isTop = b.min > 0 && b.min === max;
          const showLabel = mode !== 'month' || i % 5 === 0 || i === r.bars.length - 1;
          return (
            <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${b.label}${b.min ? ` · ${b.min}m` : ''}`}>
              <div
                className={`w-full rounded-t-[4px] transition-[height] duration-500 ${isTop ? 'bg-[var(--accent)]' : 'bg-[var(--green)]/60'}`}
                style={{ height: `${Math.max(3, Math.round((b.min / max) * 100))}%` }}
              />
              <span className={`truncate text-[8.5px] font-bold text-[var(--ink3)] ${showLabel ? '' : 'opacity-0'} ${mode === 'year' ? 'text-[7.5px]' : ''}`}>
                {mode === 'day' ? slimHour(b.label) : b.label}
              </span>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
