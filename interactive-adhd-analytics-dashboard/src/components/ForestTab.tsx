import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Lock, Play } from 'lucide-react';
import { ActivityEvent } from '../data/adhdData';
import { groveTier, nextGroveTier, TREE_MINUTES, treeStats } from '../lib/grove';
import { focusRange } from '../lib/insights';
import { AnimatedNumber, SPRING } from './Motion';
import { FocusRangeCard } from './FocusRangeCard';

interface Species {
  id: string;
  name: string;
  need: number;
  foliage: string;
  trunk?: string;
  accent?: string;
  glow?: boolean;
  blurb: string;
}

const SPECIES: Species[] = [
  { id: 'sprout', name: 'Sprout', need: 1, foliage: 'var(--green)', blurb: 'The first brave 30 minutes.' },
  { id: 'oak', name: 'Young Oak', need: 5, foliage: 'var(--green)', blurb: 'Five sessions in, it stands on its own.' },
  { id: 'cedar', name: 'Mighty Cedar', need: 10, foliage: 'var(--green)', accent: 'var(--accent)', blurb: 'Ten trees. A small canopy now.' },
  { id: 'cherry', name: 'Cherry Bloom', need: 25, foliage: '#E58BB4', trunk: '#9A6A55', blurb: 'Twenty-five sessions of soft pink proof.' },
  { id: 'celestial', name: 'Celestial Willow', need: 50, foliage: '#5F8FD9', glow: true, blurb: 'Fifty sessions. It hums quietly at night.' },
  { id: 'amber', name: 'Amber Maple', need: 100, foliage: 'var(--accent)', trunk: '#8A6248', blurb: 'One hundred trees. The grove has a name now.' },
];

const speciesAt = (idx: number, trees: number): Species => {
  const unlocked = SPECIES.filter(s => trees >= s.need);
  const pick = (idx * 7 + 3) % unlocked.length;
  return unlocked[pick] ?? SPECIES[0];
};

function SpeciesSvg({ sp }: { sp: Species }) {
  const trunk = sp.trunk ?? '#8A6248';
  if (sp.id === 'sprout') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
        <rect x="30.5" y="42" width="3.5" height="10" rx="1.75" fill={trunk} />
        <circle cx="32" cy="34" r="7.5" fill={sp.foliage} />
        <circle cx="26.5" cy="38" r="4.5" fill={sp.foliage} opacity="0.8" />
        <circle cx="37.5" cy="38" r="4.5" fill={sp.foliage} opacity="0.8" />
      </svg>
    );
  }
  if (sp.id === 'oak') {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
        <rect x="30" y="40" width="4.5" height="13" rx="2" fill={trunk} />
        <circle cx="32" cy="30" r="11" fill={sp.foliage} />
        <circle cx="24.5" cy="35" r="7" fill={sp.foliage} opacity="0.8" />
        <circle cx="39.5" cy="35" r="7" fill={sp.foliage} opacity="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
      <rect x="29" y="38" width="6" height="16" rx="2.5" fill={trunk} />
      <circle cx="32" cy="26" r="15" fill={sp.foliage} />
      <circle cx="22" cy="32" r="10" fill={sp.foliage} opacity="0.82" />
      <circle cx="42" cy="32" r="10" fill={sp.foliage} opacity="0.82" />
      {sp.accent && (
        <>
          <circle cx="26" cy="22" r="2.4" fill={sp.accent} />
          <circle cx="38" cy="28" r="2.4" fill={sp.accent} />
          <circle cx="32" cy="35" r="2.4" fill={sp.accent} />
        </>
      )}
      {sp.glow && (
        <>
          <circle cx="27" cy="19" r="2" fill="#BFE0FF" />
          <circle cx="39" cy="24" r="1.6" fill="#BFE0FF" />
          <circle cx="33" cy="30" r="1.4" fill="#BFE0FF" />
        </>
      )}
    </svg>
  );
}

const SCENE_ROWS = 5;
const SCENE_PER_ROW = 9;

export function ForestTab({ events, now, seasonEmoji, onPlant, onShop }: {
  events: ActivityEvent[];
  now: number;
  seasonEmoji: string;
  onPlant: () => void;
  onShop: () => void;
}) {
  const stats = useMemo(() => treeStats(events, now), [events, now]);
  const tier = groveTier(stats.trees);
  const next = nextGroveTier(stats.trees);
  const week = useMemo(() => focusRange(events, now, 'week'), [events, now]);
  const pct = Math.round((stats.intoTree / TREE_MINUTES) * 100);

  const shown = Math.min(stats.trees, SCENE_ROWS * SCENE_PER_ROW);
  const empty = stats.trees === 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
        className="card overflow-hidden" aria-label="Your forest"
      >
        <div className="relative h-[280px] sm:h-[340px] overflow-hidden bg-gradient-to-b from-[var(--sky-soft)] via-[var(--surface)] to-[var(--green-soft)]">
          <div className="absolute right-[10%] top-7 h-14 w-14 rounded-full bg-[var(--yellow-soft)] ring-8 ring-[var(--yellow-soft)]/40" />
          <div className="absolute left-[12%] top-9 h-4 w-16 rounded-full bg-white/70" />
          <div className="absolute left-[26%] top-14 h-3 w-10 rounded-full bg-white/60" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto h-24 w-[130%] -translate-x-[11%] rounded-[50%] bg-[var(--green)]/25" />
            <div className="absolute inset-x-[6%] bottom-2 mx-auto h-20 w-[120%] rounded-[50%] bg-[var(--green)]/45" />
          </div>
          <div className="absolute inset-0 flex items-end justify-center pb-6">
            <div className="relative h-[75%] w-full max-w-[860px]">
              {Array.from({ length: shown }, (_, i) => {
                const row = Math.floor(i / SCENE_PER_ROW);
                const col = i % SCENE_PER_ROW;
                const size = 30 + row * 9;
                const jitter = ((i * 13) % 7) - 3;
                const left = 5 + col * (90 / SCENE_PER_ROW) + row * 1.6 + jitter * 0.4;
                const bottom = 4 + row * 17;
                const sp = speciesAt(i, stats.trees);
                return (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 14, scale: 0.7 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...SPRING, delay: Math.min(i * 0.025, 0.7) }}
                    className="absolute"
                    style={{ left: `${left}%`, bottom: `${bottom}%`, width: size, height: size * 1.15 }}
                  >
                    <span className="tree-sway h-full w-full" style={{ animationDelay: `${(i % 6) * 0.4}s`, animationDuration: `${4.4 + (i % 3) * 0.7}s` }}>
                      <SpeciesSvg sp={sp} />
                    </span>
                  </motion.span>
                );
              })}
            </div>
          </div>
          {empty && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
              <p className="display text-[20px] font-semibold text-[var(--ink)]">Your forest is waiting for its first tree.</p>
              <p className="max-w-[42ch] text-[13px] font-medium text-[var(--ink2)]">Every {TREE_MINUTES} minutes of focus plants one. It never dies — even on rest days.</p>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow !text-[var(--accent)]">Forest {seasonEmoji}</p>
              <h3 className="display mt-1 text-[22px] font-semibold leading-tight tracking-tight">{tier.name}</h3>
              <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">{tier.blurb}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onPlant}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-all hover:opacity-90">
                <Play className="h-3.5 w-3.5 fill-current" /> Plant the next tree
              </button>
              <button type="button" onClick={onShop} title="Pip's outfit shop"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-3 py-2 text-[13px] font-semibold text-[var(--ink2)] cursor-pointer transition-colors hover:border-[var(--ink3)] hover:text-[var(--ink)]">
                Shop <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { v: stats.trees, label: `tree${stats.trees === 1 ? '' : 's'} planted` },
              { v: Math.round((stats.minutes / 60) * 10) / 10, label: 'hours, all time', dec: 1 },
              { v: Math.round((week.totalMin / 60) * 10) / 10, label: 'hours this week', dec: 1 },
              { v: Math.round((stats.todayMinutes / 60) * 10) / 10, label: 'hours today', dec: 1 },
            ].map(s => (
              <div key={s.label} className="rounded-[14px] bg-[var(--surface2)] p-3">
                <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={s.v} decimals={s.dec ?? 0} /></p>
                <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink2)]">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-[14px] bg-[var(--surface2)] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-[var(--ink2)]">{next ? `Next tree in ${TREE_MINUTES - stats.intoTree} focus minutes` : 'Grove is complete… keep going anyway'}</span>
              <span className="mono text-[var(--ink3)]">{pct}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface3)] ring-1 ring-[var(--line)]">
              <div className="h-full rounded-full bg-[var(--green)] transition-[width] duration-500" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
          </div>
        </div>
      </motion.section>

      <FocusRangeCard events={events} now={now} />

      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }}
        className="card p-5" aria-label="Tree species collection"
      >
        <p className="eyebrow !text-[var(--accent)]">Species collection</p>
        <h3 className="mt-1 text-[17px] font-semibold tracking-tight">Grow longer, grow rarer</h3>
        <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">Every species unlocks forever at its milestone. New trees pick from everything you have unlocked.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SPECIES.map(sp => {
            const unlocked = stats.trees >= sp.need;
            return (
              <div key={sp.id} className={`rounded-[14px] border p-3 text-center transition-colors ${unlocked ? 'border-[var(--line)] bg-[var(--surface2)]' : 'border-dashed border-[var(--line)] bg-transparent'}`}>
                <div className={`mx-auto h-14 w-14 ${unlocked ? '' : 'opacity-25 grayscale'}`}>
                  <SpeciesSvg sp={sp} />
                </div>
                <p className="mt-2 truncate text-[12.5px] font-bold text-[var(--ink)]">{sp.name}</p>
                {unlocked ? (
                  <p className="mt-0.5 text-[10.5px] font-bold leading-snug text-[var(--ink3)]">{sp.blurb}</p>
                ) : (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--ink3)]"><Lock className="h-3 w-3" /> {sp.need} trees</p>
                )}
              </div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
