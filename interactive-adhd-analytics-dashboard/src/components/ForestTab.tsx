import { useMemo, useRef } from 'react';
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

function SpeciesShape({ sp }: { sp: Species }) {
  const trunk = sp.trunk ?? '#8A6248';
  if (sp.id === 'sprout') {
    return (
      <>
        <rect x="30.5" y="42" width="3.5" height="10" rx="1.75" fill={trunk} />
        <circle cx="32" cy="34" r="7.5" fill={sp.foliage} />
        <circle cx="26.5" cy="38" r="4.5" fill={sp.foliage} opacity="0.8" />
        <circle cx="37.5" cy="38" r="4.5" fill={sp.foliage} opacity="0.8" />
      </>
    );
  }
  if (sp.id === 'oak') {
    return (
      <>
        <rect x="30" y="40" width="4.5" height="13" rx="2" fill={trunk} />
        <circle cx="32" cy="30" r="11" fill={sp.foliage} />
        <circle cx="24.5" cy="35" r="7" fill={sp.foliage} opacity="0.8" />
        <circle cx="39.5" cy="35" r="7" fill={sp.foliage} opacity="0.8" />
      </>
    );
  }
  return (
    <>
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
    </>
  );
}

function SpeciesSvg({ sp }: { sp: Species }) {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
      <SpeciesShape sp={sp} />
    </svg>
  );
}

const GRID = 7;
const TW = 60;
const TH = 30;
const CX = 250;
const TOP_Y = 34;
const MAX_DEPTH = (GRID - 1) * 2;

type Slot = { col: number; row: number; order: number; depth: number; gx: number; gy: number };

function useSlots(trees: number) {
  return useMemo(() => {
    const all: Slot[] = [];
    for (let col = 0; col < GRID; col++) {
      for (let row = 0; row < GRID; row++) {
        all.push({
          col, row,
          order: (col * 13 + row * 29) % 97,
          depth: col + row,
          gx: CX + (col - row) * (TW / 2),
          gy: TOP_Y + (col + row) * (TH / 2),
        });
      }
    }
    const planted = [...all].sort((a, b) => a.order - b.order).slice(0, Math.min(trees, GRID * GRID));
    const plantedSet = new Set(planted);
    const painted = [...planted].sort((a, b) => a.depth - b.depth || a.col - b.col);
    const tufts = all.filter(s => !plantedSet.has(s) && s.order % 3 === 0 && s.depth >= 2);
    const next = trees < GRID * GRID ? all.find(s => !plantedSet.has(s) && s.depth >= 4) ?? all.find(s => !plantedSet.has(s)) ?? null : null;
    return { painted, tufts, nextSlot: next };
  }, [trees]);
}

const BASE_W: Record<string, number> = { sprout: 30, oak: 36 };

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
  const { painted, tufts, nextSlot } = useSlots(stats.trees);
  const empty = stats.trees === 0;
  const sceneRef = useRef<HTMLElement>(null);
  const night = useMemo(() => { const h = new Date(now).getHours(); return h >= 19 || h < 6; }, [now]);

  const tilt = (e: React.PointerEvent) => {
    const el = sceneRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', String(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))));
    el.style.setProperty('--my', String(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))));
  };
  const tiltReset = () => {
    const el = sceneRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '0');
    el.style.setProperty('--my', '0');
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <motion.section
        ref={sceneRef}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
        className="card overflow-hidden" aria-label="Your forest"
        onPointerMove={tilt} onPointerLeave={tiltReset}
      >
        <div className={`relative h-[300px] sm:h-[380px] overflow-hidden ${night ? 'bg-gradient-to-b from-[#16233F] via-[#1D2E52] to-[#123527]' : 'bg-gradient-to-b from-[var(--sky-soft)] via-[var(--surface)] to-[var(--green-soft)]'}`}>
          {night && (
            <div className="absolute inset-0" aria-hidden>
              {Array.from({ length: 16 }, (_, i) => (
                <span
                  key={i}
                  className="star-twinkle absolute rounded-full bg-white"
                  style={{
                    left: `${(i * 37 + 13) % 96 + 2}%`,
                    top: `${(i * 23 + 7) % 55 + 3}%`,
                    width: i % 4 === 0 ? 3 : 2,
                    height: i % 4 === 0 ? 3 : 2,
                    animationDelay: `${(i % 7) * 0.6}s`,
                  }}
                />
              ))}
            </div>
          )}
          {night ? (
            <div
              className="absolute right-[12%] top-7"
              style={{ transform: 'translate(calc(var(--mx, 0) * 10px), calc(var(--my, 0) * 6px))' }}
            >
              <div className="h-12 w-12 rounded-full bg-[#E8ECF4] shadow-[0_0_24px_6px_rgba(232,236,244,0.25)]">
                <div className="ml-2 mt-2 h-2.5 w-2.5 rounded-full bg-[#C9D2E4]" />
                <div className="ml-5 mt-1 h-2 w-2 rounded-full bg-[#C9D2E4]" />
              </div>
            </div>
          ) : (
            <div
              className="absolute right-[12%] top-7 h-14 w-14 rounded-full bg-[var(--yellow-soft)] ring-8 ring-[var(--yellow-soft)]/40"
              style={{ transform: 'translate(calc(var(--mx, 0) * 10px), calc(var(--my, 0) * 6px))' }}
            />
          )}
          <div
            className={`cloud-a absolute left-[10%] top-10 ${night ? 'opacity-40' : ''}`}
            style={{ transform: 'translate(calc(var(--mx, 0) * -18px), calc(var(--my, 0) * -8px))' }}
          >
            <div className="h-4 w-16 rounded-full bg-white/70" />
            <div className="-mt-2 ml-6 h-3 w-10 rounded-full bg-white/60" />
          </div>
          <div
            className={`cloud-b absolute right-[22%] top-16 ${night ? 'opacity-40' : ''}`}
            style={{ transform: 'translate(calc(var(--mx, 0) * -12px), calc(var(--my, 0) * -5px))' }}
          >
            <div className="h-3 w-12 rounded-full bg-white/55" />
          </div>
          {night && (
            <div className="absolute inset-x-0 bottom-10" aria-hidden>
              {[18, 42, 63, 82].map((left, i) => (
                <span
                  key={i}
                  className="firefly absolute h-1.5 w-1.5 rounded-full bg-[#FFE38A] shadow-[0_0_8px_3px_rgba(255,227,138,0.45)]"
                  style={{ left: `${left}%`, animationDelay: `${i * 1.3}s` }}
                />
              ))}
            </div>
          )}

          <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '900px' }}>
            <div className="island-tilt w-full max-w-[560px] px-4" style={{ filter: night ? 'brightness(0.68) saturate(0.92)' : 'none', transition: 'filter 900ms ease' }}>
              <svg viewBox="0 0 500 330" className="h-auto w-full" role="img" aria-label="Isometric grove island">
                <defs>
                  <linearGradient id="groveGrass" x1="0" y1="0" x2="0.35" y2="1">
                    <stop offset="0" stopColor="#8ED3A0" />
                    <stop offset="0.55" stopColor="#5FBE84" />
                    <stop offset="1" stopColor="#3E9463" />
                  </linearGradient>
                  <linearGradient id="groveSoil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#9A6A4A" />
                    <stop offset="1" stopColor="#6E4630" />
                  </linearGradient>
                  <radialGradient id="groveWater" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" stopColor="#7FC4E8" stopOpacity="0.75" />
                    <stop offset="1" stopColor="#7FC4E8" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <ellipse className="water-shimmer" cx={CX} cy={TOP_Y + GRID * TH + 4} rx={222} ry={40} fill="url(#groveWater)" />
                <ellipse cx={CX} cy={TOP_Y + GRID * TH + 2} rx={150} ry={26} fill="#8FCDEA" opacity="0.35" />

                <path
                  d={`M ${CX - GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX} ${TOP_Y + GRID * TH} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2 + 34} L ${CX} ${TOP_Y + GRID * TH + 36} L ${CX - GRID * TW / 2} ${TOP_Y + GRID * TH / 2 + 34} Z`}
                  fill="url(#groveSoil)"
                />
                <path
                  d={`M ${CX} ${TOP_Y + GRID * TH} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2 + 30} L ${CX} ${TOP_Y + GRID * TH + 32} Z`}
                  fill="#5A3826" opacity="0.55"
                />
                <path
                  d={`M ${CX} ${TOP_Y} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX} ${TOP_Y + GRID * TH} L ${CX - GRID * TW / 2} ${TOP_Y + GRID * TH / 2} Z`}
                  fill="url(#groveGrass)"
                />
                <path
                  d={`M ${CX} ${TOP_Y} L ${CX + GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX} ${TOP_Y + GRID * TH}`}
                  fill="none" stroke="#DFF5E4" strokeOpacity="0.5" strokeWidth="2"
                />
                <path
                  d={`M ${CX} ${TOP_Y} L ${CX - GRID * TW / 2} ${TOP_Y + GRID * TH / 2} L ${CX} ${TOP_Y + GRID * TH}`}
                  fill="none" stroke="#2C6E4C" strokeOpacity="0.35" strokeWidth="2"
                />

                {tufts.map(s => (
                  <g key={`t${s.col}-${s.row}`} stroke="#2C6E4C" strokeWidth="2" strokeLinecap="round" opacity="0.5">
                    <line x1={s.gx - 4} y1={s.gy} x2={s.gx - 5} y2={s.gy - 6} />
                    <line x1={s.gx} y1={s.gy} x2={s.gx} y2={s.gy - 8} />
                    <line x1={s.gx + 4} y1={s.gy} x2={s.gx + 5} y2={s.gy - 6} />
                  </g>
                ))}

                {nextSlot && (
                  <g opacity="0.7">
                    <title>{`Next tree in ${Math.max(1, TREE_MINUTES - stats.intoTree)} focus minutes`}</title>
                    <circle cx={nextSlot.gx} cy={nextSlot.gy - 9} r={11} fill="none" stroke="#2C6E4C" strokeDasharray="3 4" strokeWidth="1.6" />
                    <path d={`M ${nextSlot.gx} ${nextSlot.gy} L ${nextSlot.gx} ${nextSlot.gy - 5}`} stroke="#2C6E4C" strokeWidth="1.6" strokeLinecap="round" />
                    <circle cx={nextSlot.gx} cy={nextSlot.gy - 8} r={3.4} fill="none" stroke="#2C6E4C" strokeWidth="1.4" />
                  </g>
                )}

                {painted.map((s, i) => {
                  const sp = speciesAt(i, stats.trees);
                  const scale = 0.62 + (s.depth / MAX_DEPTH) * 0.55;
                  const w = (BASE_W[sp.id] ?? 44) * scale;
                  const h = w * 1.05;
                  return (
                    <g key={`p${s.col}-${s.row}`}>
                      <ellipse cx={s.gx} cy={s.gy} rx={w * 0.34} ry={w * 0.15} fill="#1E4D38" opacity="0.16" />
                      {night && sp.glow && <circle cx={s.gx} cy={s.gy - h * 0.55} r={w * 0.7} fill="#BFE0FF" opacity="0.2" />}
                      <motion.svg
                        x={s.gx - w / 2} y={s.gy - h} width={w} height={h}
                        viewBox="0 0 64 64" preserveAspectRatio="xMidYMax meet"
                        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING, delay: Math.min(i * 0.03, 0.8) }}
                        style={{ transformBox: 'fill-box', overflow: 'visible' }}
                      >
                        <g className="tree-sway" style={{ animationDelay: `${(i % 6) * 0.4}s`, animationDuration: `${4.4 + (i % 3) * 0.7}s` }}>
                          <SpeciesShape sp={sp} />
                        </g>
                      </motion.svg>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {empty && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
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
