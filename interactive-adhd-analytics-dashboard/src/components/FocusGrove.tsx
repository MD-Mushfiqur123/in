import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sprout, TrendingUp } from 'lucide-react';
import { ActivityEvent } from '../data/adhdData';
import { TREE_MINUTES, groveTier, nextGroveTier, treeStage, treeStats, type TreeStage } from '../lib/grove';

export type { TreeStage };
import { AnimatedNumber, SPRING } from './Motion';
import banner from '../assets/images/grove-banner.webp';

export const TreeSvg = ({ stage }: { stage: TreeStage }) => {
  if (stage === 'mighty') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
        <rect x="29" y="38" width="6" height="16" rx="2.5" fill="#8A6248" />
        <circle cx="32" cy="26" r="15" fill="var(--green)" />
        <circle cx="22" cy="32" r="10" fill="var(--green)" opacity="0.82" />
        <circle cx="42" cy="32" r="10" fill="var(--green)" opacity="0.82" />
        <circle cx="26" cy="22" r="2.4" fill="var(--accent)" />
        <circle cx="38" cy="28" r="2.4" fill="var(--accent)" />
        <circle cx="32" cy="35" r="2.4" fill="var(--accent)" />
      </svg>
    );
  }
  if (stage === 'young') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
        <rect x="30" y="40" width="4.5" height="13" rx="2" fill="#8A6248" />
        <circle cx="32" cy="30" r="11" fill="var(--green)" />
        <circle cx="24.5" cy="35" r="7" fill="var(--green)" opacity="0.8" />
        <circle cx="39.5" cy="35" r="7" fill="var(--green)" opacity="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
      <rect x="30.5" y="42" width="3.5" height="10" rx="1.75" fill="#8A6248" />
      <circle cx="32" cy="34" r="7.5" fill="var(--green)" />
      <circle cx="26.5" cy="38" r="4.5" fill="var(--green)" opacity="0.8" />
      <circle cx="37.5" cy="38" r="4.5" fill="var(--green)" opacity="0.8" />
    </svg>
  );
};

export function FocusGrove({ events, now }: { events: ActivityEvent[]; now: number }) {
  const stats = useMemo(() => treeStats(events, now), [events, now]);
  const tier = groveTier(stats.trees);
  const next = nextGroveTier(stats.trees);
  const shown = Math.min(stats.trees, 24);
  const pct = Math.round((stats.intoTree / TREE_MINUTES) * 100);
  const todayTrees = Math.floor(stats.todayMinutes / TREE_MINUTES);

  return (
    <section className="card overflow-hidden" aria-label="Focus grove">
      <div className="relative h-36 sm:h-44">
        <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[rgba(251,247,241,0.92)] via-[rgba(251,247,241,0.35)] to-transparent p-4 sm:p-5">
          <p className="eyebrow !text-[var(--accent)]">Focus grove</p>
          <h3 className="display text-[22px] font-semibold leading-tight tracking-tight text-[var(--ink)]">{tier.name}</h3>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-[13px] font-medium text-[var(--ink2)]">{tier.blurb}</p>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-[14px] bg-[var(--surface2)] p-3">
            <p className="mono text-[24px] font-semibold leading-none text-[var(--ink)]"><AnimatedNumber value={stats.trees} /></p>
            <p className="mt-1.5 text-[11px] font-bold text-[var(--ink2)]">tree{stats.trees === 1 ? '' : 's'} planted</p>
          </div>
          <div className="rounded-[14px] bg-[var(--surface2)] p-3">
            <p className="mono text-[24px] font-semibold leading-none text-[var(--ink)]"><AnimatedNumber value={Math.round(stats.minutes / 6) / 10} decimals={1} suffix="h" /></p>
            <p className="mt-1.5 text-[11px] font-bold text-[var(--ink2)]">focused, all time</p>
          </div>
          <div className="rounded-[14px] bg-[var(--surface2)] p-3">
            <p className="mono text-[24px] font-semibold leading-none text-[var(--ink)]"><AnimatedNumber value={todayTrees} /></p>
            <p className="mt-1.5 text-[11px] font-bold text-[var(--ink2)]">planted today</p>
          </div>
        </div>

        {stats.trees > 0 && (
          <div className="mt-4 flex flex-wrap items-end gap-1.5" aria-label="Your latest trees">
            {Array.from({ length: shown }, (_, i) => {
              const idx = stats.trees - 1 - i;
              const stage = treeStage(idx);
              const size = stage === 'mighty' ? 'h-9 w-9' : stage === 'young' ? 'h-8 w-8' : 'h-7 w-7';
              return (
                <motion.span key={idx} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: i * 0.03 }}
                  className={`${size} ${i === 0 ? 'drop-shadow-[0_0_6px_rgba(46,157,107,0.45)]' : ''}`}>
                  <span className="tree-sway h-full w-full" style={{ animationDelay: `${(i % 6) * 0.4}s`, animationDuration: `${4.4 + (i % 3) * 0.7}s` }}>
                    <TreeSvg stage={stage} />
                  </span>
                </motion.span>
              );
            })}
          </div>
        )}

        <div className="mt-4 rounded-[14px] bg-[var(--surface2)] p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-[var(--ink2)]"><Sprout className="h-3.5 w-3.5 text-[var(--green)]" />
              {next ? `Next tree in ${TREE_MINUTES - stats.intoTree} focus minutes` : 'Grove is complete… keep going anyway'}
            </span>
            <span className="mono text-[var(--ink3)]">{pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface3)]">
            <div className="h-full rounded-full bg-[var(--green)] transition-[width] duration-500" style={{ width: `${Math.max(4, pct)}%` }} />
          </div>
          {next && (
            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink3)]">
              <TrendingUp className="h-3 w-3" /> {next.name} at {next.min} trees · {next.min - stats.trees} to go
            </p>
          )}
        </div>

        <p className="mt-3 text-[11px] font-bold text-[var(--ink3)]">
          Every {TREE_MINUTES} minutes from the focus timer or a body double plants one tree. They never die — even on rest days.
        </p>
      </div>
    </section>
  );
}