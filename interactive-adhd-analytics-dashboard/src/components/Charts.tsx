import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import {
  TimeSeriesPoint, HourlySlotMetric, SanctuaryItem, DomainSegment, EnergyLevel,
  DOMAIN_META, ENERGY_META,
} from '../data/adhdData';
import type { HeatmapDay } from '../lib/analytics';
import { AnimatedNumber, SPRING, EXIT } from './Motion';
import { useT, useLang, domainLabel, energyLabel, translateGame, fmtHourL } from '../lib/i18n';

const P = 'var(--blue)';
const S = 'var(--accent)';

function smoothPath(pts: Array<[number, number]>): string {
  if (pts.length < 2) return pts.length ? `M ${pts[0][0]} ${pts[0][1]}` : '';
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const t = 0.2;
    d += ` C ${(p1[0] + (p2[0] - p0[0]) * t).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * t).toFixed(1)}, ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * t).toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function SectionTitle({ kicker, title, right }: { kicker: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="eyebrow">{kicker}</p>
        <h3 className="mt-1 text-[17px] leading-tight text-[var(--ink)]">{title}</h3>
      </div>
      {right}
    </div>
  );
}

function Pill({ id, label, active, onClick }: { id: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button key={id} type="button" onClick={onClick} aria-pressed={active}
      className={`relative rounded-full px-3 py-1.5 text-[13px] font-medium cursor-pointer transition-colors ${active ? 'text-[var(--ink)]' : 'text-[var(--ink3)] hover:text-[var(--ink2)]'}`}>
      {active && <motion.span layoutId={`pill-${id}`} transition={{ type: 'spring', duration: 0.28, bounce: 0 }} className="absolute inset-0 rounded-full bg-[var(--surface)] border border-[var(--line-strong)]" />}
      <span className="relative">{label}</span>
    </button>
  );
}

/* ---------------- Momentum line chart ---------------- */
export function MomentumChart({ data, periodLabel }: { data: TimeSeriesPoint[]; periodLabel: string }) {
  const [mode, setMode] = useState<'out' | 'focus'>('out');
  const [hover, setHover] = useState<number | null>(null);
  const tr = useT();

  const W = 780, H = 260, PL = 36, PR = 16, PT = 18, PB = 34;
  const pw = W - PL - PR, ph = H - PT - PB;

  const primary = data.map(d => (mode === 'out' ? d.tasksCompleted : d.focusHours));
  const secondary = data.map(d => (mode === 'out' ? d.notesCaptured : +(d.flowScore / 20).toFixed(1)));
  const max = Math.max(...primary, ...secondary, 2);

  const X = (i: number) => (data.length <= 1 ? PL + pw / 2 : PL + (i / (data.length - 1)) * pw);
  const Y = (v: number) => PT + ph - (Math.min(1, Math.max(0, v / max)) * ph);

  const pPts: Array<[number, number]> = primary.map((v, i) => [X(i), Y(v)]);
  const sPts: Array<[number, number]> = secondary.map((v, i) => [X(i), Y(v)]);
  const pPath = smoothPath(pPts), sPath = smoothPath(sPts);
  const area = pPts.length > 1 ? `${pPath} L ${pPts[pPts.length - 1][0]} ${PT + ph} L ${pPts[0][0]} ${PT + ph} Z` : '';

  const idx = hover ?? data.length - 1;
  const active = data[idx];
  const totalTasks = data.reduce((a, d) => a + d.tasksCompleted, 0);
  const totalNotes = data.reduce((a, d) => a + d.notesCaptured, 0);
  const totalFocus = data.reduce((a, d) => a + d.focusHours, 0);
  const avgFlow = Math.round(data.reduce((a, d) => a + d.flowScore, 0) / Math.max(1, data.length));
  const top = Math.max(2, Math.ceil(max));
  const step = top > 8 ? 4 : top > 4 ? 2 : 1;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step).map(v => ({ v, y: Y(v) }));

  const isEmpty = data.every(d => d.tasksCompleted === 0 && d.notesCaptured === 0 && d.focusHours === 0);
  if (isEmpty) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 h-full flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div><p className="eyebrow">{periodLabel}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chTitle}</h3></div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <svg width="220" height="56" viewBox="0 0 220 56" aria-hidden className="text-[var(--surface3)]"><path d="M4 40 C 40 40, 50 24, 80 26 S 130 44, 160 22 S 200 10, 216 14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" /></svg>
          <p className="mt-4 text-[14px] font-medium text-[var(--ink2)]">{tr.chEmptyT}</p>
          <p className="mt-1 max-w-[34ch] text-[13px] leading-snug text-[var(--ink3)]">{tr.chEmptyS}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 h-full flex flex-col">
      <SectionTitle kicker={periodLabel} title={tr.chTitle}
        right={
          <div className="flex rounded-full bg-[var(--surface2)] p-1 shrink-0">
            <Pill id="out" label={tr.chTitle} active={mode === 'out'} onClick={() => setMode('out')} />
            <Pill id="focus" label={tr.chFocusFlow} active={mode === 'focus'} onClick={() => setMode('focus')} />
          </div>
        } />

      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <p className="eyebrow">{mode === 'out' ? tr.chFinished : tr.chFocusHours}</p>
          <p className="display mono text-[30px] leading-none text-[var(--blue)]">
            {mode === 'out' ? <AnimatedNumber value={totalTasks} /> : <AnimatedNumber value={totalFocus} decimals={1} />}
            <span className="ml-1 text-[13px] font-medium text-[var(--ink3)]">{mode === 'out' ? tr.chGoals : tr.chHours}</span>
          </p>
        </div>
        <div>
          <p className="eyebrow">{mode === 'out' ? tr.chCaptured : tr.chFlowScore}</p>
          <p className="display mono text-[30px] leading-none text-[var(--accent)]">
            {mode === 'out' ? <AnimatedNumber value={totalNotes} /> : <AnimatedNumber value={avgFlow} />}
            <span className="ml-1 text-[13px] font-medium text-[var(--ink3)]">{mode === 'out' ? tr.chNotesS : tr.chAverage}</span>
          </p>
        </div>
        <div className="ml-auto hidden md:flex items-center gap-4 text-[12px] font-medium text-[var(--ink2)]">
          <span className="flex items-center gap-1.5"><span className="h-[3px] w-5 rounded bg-[var(--blue)] inline-block" />{mode === 'out' ? tr.chGoalsFinished : tr.chFocusHours}</span>
          <span className="flex items-center gap-1.5"><span className="h-0 w-5 rounded inline-block border-t-[3px] border-dashed border-[var(--accent)]" />{mode === 'out' ? 'Notes captured' : 'Flow score'}</span>
        </div>
      </div>

      <div className="relative mt-3 flex-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[190px] sm:h-[210px] overflow-visible" role="img" aria-label="Momentum chart">
          <defs>
            <linearGradient id="areaBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={P} stopOpacity="0.22" />
              <stop offset="100%" stopColor={P} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={PL} y1={t.y} x2={W - PR} y2={t.y} stroke="var(--line)" strokeDasharray={i === 0 ? undefined : '3 5'} strokeWidth="1" />
              <text x={PL - 8} y={t.y + 4} textAnchor="end" fontSize="11" fill="var(--ink3)" className="mono">{t.v}</text>
            </g>
          ))}
          <path d={area} fill="url(#areaBlue)" className="transition-all duration-500" />
          <path d={sPath} fill="none" stroke={S} strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" className="transition-all duration-500" />
          <path d={pPath} fill="none" stroke={P} strokeWidth="3" strokeLinecap="round" className="transition-all duration-500" />
          {pPts[idx] && <line x1={pPts[idx][0]} y1={PT} x2={pPts[idx][0]} y2={PT + ph} stroke="var(--ink3)" strokeDasharray="3 3" strokeWidth="1" />}
          {data.map((d, i) => (
            <g key={d.label + i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
              <rect x={X(i) - pw / Math.max(1, data.length) / 2} y={PT} width={pw / Math.max(1, data.length)} height={ph} fill="transparent" />
              <text x={X(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={i === idx ? 'var(--ink)' : 'var(--ink2)'} fontWeight={i === idx ? 900 : 600} className="mono">{d.label}</text>
              <circle cx={X(i)} cy={sPts[i][1]} r={i === idx ? 5.5 : 3.5} fill="var(--surface)" stroke={S} strokeWidth="2.5" className="transition-all duration-200" />
              <circle cx={X(i)} cy={pPts[i][1]} r={i === idx ? 6.5 : 4} fill={i === idx ? P : 'var(--surface)'} stroke={P} strokeWidth="2.5" className="transition-all duration-200" />
            </g>
          ))}
        </svg>

        <AnimatePresence>
          {hover !== null && active && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}
              transition={{ duration: 0.12 }}
              style={{ left: `${Math.min(70, Math.max(0, (X(idx) - PL) / pw * 100))}%` }}
              className="pointer-events-none absolute top-0 z-10 w-max rounded-[10px] bg-[var(--surface)] border border-[var(--line-strong)] px-3 py-2 text-[var(--ink)] max-w-[220px]"
            >
              <p className="text-[11px] font-medium text-[var(--ink3)]">{active.subLabel}</p>
              <div className="mono mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[12px]">
                <span className="text-[var(--ink2)]">{tr.chFinished}</span><span className="text-right font-medium">{active.tasksCompleted}</span>
                <span className="text-[var(--ink2)]">{tr.chNotesT}</span><span className="text-right font-medium">{active.notesCaptured}</span>
                <span className="text-[var(--ink2)]">{tr.chFocusT}</span><span className="text-right font-medium">{active.focusHours}h</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </motion.div>
  );
}

/* ---------------- Donut ---------------- */
export function DomainDonut({ items, activeDomain, onSelectDomain, activeEnergy, onSelectEnergy, isDark }: {
  items: SanctuaryItem[];
  activeDomain: DomainSegment | 'All'; onSelectDomain: (d: DomainSegment | 'All') => void;
  activeEnergy: EnergyLevel | 'All'; onSelectEnergy: (e: EnergyLevel | 'All') => void;
  isDark: boolean;
}) {
  const [dim, setDim] = useState<'domain' | 'energy'>('domain');
  const tr = useT();
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const total = items.length;

  const slices =
    dim === 'domain'
      ? (['Work', 'Creative', 'Life Admin', 'Quick Capture'] as DomainSegment[]).map(dom => {
          const m = items.filter(i => i.domain === dom);
          return { key: dom as string, label: dom, count: m.length, mins: m.reduce((a, i) => a + i.focusMinutesLogged, 0), pct: total ? Math.round((m.length / total) * 100) : 0, color: isDark ? DOMAIN_META[dom].darkColor : DOMAIN_META[dom].color };
        })
      : (['High Focus', 'Medium Flow', 'Low Spoon'] as EnergyLevel[]).map(en => {
          const m = items.filter(i => i.energy === en);
          return { key: en as string, label: en, count: m.length, mins: m.reduce((a, i) => a + i.focusMinutesLogged, 0), pct: total ? Math.round((m.length / total) * 100) : 0, color: isDark ? ENERGY_META[en].darkBadgeColor : ENERGY_META[en].badgeColor };
        });

  const R = 70, C = 2 * Math.PI * R;
  let cum = 0;
  const focused = slices.find(s => s.key === hoverKey) ?? slices.find(s => (dim === 'domain' ? activeDomain : activeEnergy) === s.key) ?? slices.reduce((best, s) => (s.count > best.count ? s : best), slices[0]);
  const clickSlice = (key: string) => {
    if (dim === 'domain') onSelectDomain(activeDomain === key ? 'All' : (key as DomainSegment));
    else onSelectEnergy(activeEnergy === key ? 'All' : (key as EnergyLevel));
  };

  if (total === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 h-full flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div><p className="eyebrow">{tr.chWhere}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chByArea}</h3></div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <svg width="150" height="150" viewBox="0 0 150 150" aria-hidden><circle cx="75" cy="75" r={R} fill="none" stroke="var(--surface3)" strokeWidth="14" /></svg>
          <p className="mt-4 text-[14px] font-medium text-[var(--ink2)]">{tr.chDonutEmptyT}</p>
          <p className="mt-1 max-w-[26ch] text-[13px] leading-snug text-[var(--ink3)]">{tr.chDonutEmptyS}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 h-full flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="eyebrow">{tr.chWhere}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chByArea}</h3></div>
        <div className="flex rounded-full bg-[var(--surface2)] p-1 shrink-0">
          <Pill id="domain" label={tr.chAreas} active={dim === 'domain'} onClick={() => setDim('domain')} />
          <Pill id="energy" label={tr.chEnergy} active={dim === 'energy'} onClick={() => setDim('energy')} />
        </div>
      </div>

      <div className="mt-5 flex items-center gap-5">
        <div className="relative w-[124px] h-[124px] shrink-0">
          <svg width="124" height="124" viewBox="0 0 148 148" className="h-full w-full -rotate-90">
            <circle cx="74" cy="74" r={R} fill="none" stroke="var(--surface2)" strokeWidth="14" />
            {slices.filter(s => s.count > 0).map(s => {
              const frac = s.count / total;
              const dash = `${Math.max(0, frac * C - 2.5)} ${C}`;
              const off = -cum * C; cum += frac;
              const isH = hoverKey === s.key;
              const isSel = dim === 'domain' ? activeDomain === s.key : activeEnergy === s.key;
              return (
                <circle key={s.key} cx="74" cy="74" r={R} fill="none" stroke={s.color}
                  strokeWidth={isH || isSel ? 18 : 14} strokeDasharray={dash} strokeDashoffset={off} strokeLinecap="butt"
                  onMouseEnter={() => setHoverKey(s.key)} onMouseLeave={() => setHoverKey(null)}
                  onClick={() => clickSlice(s.key)} className="cursor-pointer transition-all duration-300"
                  style={{ opacity: hoverKey && hoverKey !== s.key ? 0.35 : 1 }} />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="display mono text-[26px] leading-none" style={{ color: focused.color }}>{focused.pct}%</span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 divide-y divide-[var(--line)]">
          {slices.map(s => {
            const sel = dim === 'domain' ? activeDomain === s.key : activeEnergy === s.key;
            return (
              <li key={s.key}>
                <button type="button" onMouseEnter={() => setHoverKey(s.key)} onMouseLeave={() => setHoverKey(null)} onClick={() => clickSlice(s.key)} aria-pressed={sel}
                  className={`flex w-full items-center gap-3 py-2 text-left cursor-pointer transition-opacity ${hoverKey && hoverKey !== s.key ? 'opacity-40' : 'opacity-100'}`}>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />
                  <span className={`min-w-0 flex-1 truncate text-[13px] ${sel ? 'font-semibold text-[var(--ink)]' : 'font-medium text-[var(--ink2)]'}`}>{dim === 'domain' ? domainLabel(tr, s.label) : energyLabel(tr, s.label)}</span>
                  <span className="mono w-5 text-right text-[13px] text-[var(--ink2)]">{s.count}</span>
                  <span className="mono w-9 text-right text-[12px] text-[var(--ink3)]">{s.pct}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-auto pt-4 text-[12px] text-[var(--ink3)]">{tr.chTapRow}</p>
    </motion.div>
  );
}

/* ---------------- Hour bars ---------------- */
export function HourBars({ slots, selectedHour, onSelectHour }: {
  slots: HourlySlotMetric[]; selectedHour: number | null; onSelectHour: (h: number | null) => void;
}) {
  const [hoverHour, setHoverHour] = useState<number | null>(null);
  const tr = useT();
  const lang = useLang();
  const hLabel = (h: number) => fmtHourL(lang, h);
  const totals = slots.map(s => s.completedCount + s.notesCount);
  const hasData = totals.some(t => t > 0);
  const max = Math.max(...totals, 1);
  const peakHour = slots[totals.indexOf(Math.max(...totals))];
  const active = slots.find(s => s.hour === hoverHour) ?? slots.find(s => s.hour === selectedHour) ?? (hasData ? peakHour : null);
  const nowHour = new Date().getHours();

  if (!hasData) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 h-full flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div><p className="eyebrow">{tr.chTimeVis}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chHourByHour}</h3></div>
        </div>
        <div className="flex flex-1 flex-col justify-center py-8">
          <div className="flex items-end gap-2 h-24">
            {slots.map(s => (
              <div key={s.hour} className="flex flex-1 flex-col items-center gap-2">
                <div className="w-full h-[3px] rounded-full bg-[var(--surface3)]" />
                <span className={`mono text-[10px] ${s.hour === nowHour ? 'font-semibold text-[var(--accent)]' : 'text-[var(--ink3)]'}`}>{hLabel(s.hour)}</span>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-[13px] leading-snug text-[var(--ink3)]">{tr.chHourEmpty}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div><p className="eyebrow">{tr.chTimeVis}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chHourByHour}</h3></div>
        <span className="mono shrink-0 text-[12px] font-medium text-[var(--ink2)]">{tr.chPeak} <b className="font-semibold text-[var(--ink)]">{hLabel(peakHour.hour)}</b></span>
      </div>

      <div className="mt-6 grid grid-cols-8 gap-2 items-end h-[150px]">
        {slots.map((slot, i) => {
          const total = totals[i];
          const hPct = Math.max(4, Math.round((total / max) * 100));
          const isH = hoverHour === slot.hour, isSel = selectedHour === slot.hour, isPeak = peakHour.hour === slot.hour;
          return (
            <button key={slot.hour} type="button" onMouseEnter={() => setHoverHour(slot.hour)} onMouseLeave={() => setHoverHour(null)}
              onClick={() => onSelectHour(isSel ? null : slot.hour)} aria-pressed={isSel}
              className="flex h-full flex-col items-center justify-end cursor-pointer" title={`${hLabel(slot.hour)} · ${total}`}>
              <span className={`mono mb-1.5 text-[11px] ${isH || isSel ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink3)]'}`}>{total}</span>
              <motion.div className="w-full rounded-t-[8px]"
                initial={{ height: 0 }} animate={{ height: `${hPct}%`, opacity: selectedHour !== null && !isSel ? 0.3 : 1 }}
                transition={{ type: 'spring', duration: 0.5, bounce: 0, delay: i * 0.02 }}
                style={{ background: isPeak || isSel ? 'var(--accent)' : 'var(--ink3)' }} />
              <span className={`mono mt-2 text-[10px] sm:text-[11px] ${isH || isSel || slot.hour === nowHour ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink3)]'}`}>{hLabel(slot.hour)}</span>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[14px] font-semibold text-[var(--ink)]">{hLabel(active.hour)} <span className="font-medium text-[var(--ink2)]">· {translateGame(tr, active.windowTitle)}</span></p>
            {active.avgFocusMinutes > 0 && <span className="mono text-[12px] text-[var(--ink3)]">{tr.chSessions(active.avgFocusMinutes)}</span>}
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink2)]">{translateGame(tr, active.adhdStateNote)}</p>
        </div>
      )}
    </motion.div>
  );
}

/* ---------------- 12-Week Activity Heatmap ---------------- */
const HEAT_COLORS = ['var(--surface2)', '#F6CDB4', '#EFA074', '#E8753A', '#C94E12'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function ActivityHeatmap({ grid }: { grid: HeatmapDay[][] }) {
  const [hover, setHover] = useState<HeatmapDay | null>(null);
  const tr = useT();
  const lang = useLang();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const flat = grid.flat().filter(c => !c.future);
  const activeDays = flat.filter(c => c.wins > 0 || c.focusMin > 0 || c.rest).length;
  const totalWins = flat.reduce((sum, cell) => sum + cell.wins, 0);
  const totalFocusHours = Math.round(flat.reduce((sum, cell) => sum + cell.focusMin, 0) / 6) / 10;
  const restDays = flat.filter(cell => cell.rest).length;
  const weekdayWins = new Array(7).fill(0) as number[];
  for (const cell of flat) weekdayWins[new Date(cell.day).getDay()] += cell.wins;
  const bestIndex = weekdayWins.reduce((best, count, index) => count > weekdayWins[best] ? index : best, 0);
  const bestDay = totalWins > 0 ? ['chSun', 'chMon', 'chTue', 'chWed', 'chThu', 'chFri', 'chSat'][bestIndex] : '';
  const maxWins = Math.max(4, ...flat.map(c => c.wins));
  const level = (c: HeatmapDay): number => {
    if (c.wins === 0 && c.focusMin === 0) return 0;
    const score = c.wins + Math.floor(c.focusMin / 25);
    return Math.min(4, Math.max(1, Math.ceil((score / maxWins) * 4)));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="eyebrow">{tr.chTwelve}</p><h3 className="mt-1 text-[17px] leading-tight">{tr.chShowedUp}</h3></div>
        <span className="mono shrink-0 rounded-full bg-[var(--surface2)] px-3 py-1.5 text-[12px] font-medium text-[var(--ink2)]">{tr.chActiveDays(activeDays)}</span>
      </div>

      <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(210px,0.65fr)] lg:items-center">
        <div className="overflow-x-auto no-scrollbar">
        <div className="heatmap">
          <span aria-hidden />
          {grid.map((week, wi) => {
            const first = new Date(week[0].day);
            const show = wi === 0 || first.getDate() <= 7;
            return <span key={wi} className="heatmap-month">{show ? first.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { month: 'short' }) : ''}</span>;
          })}
          {DOW.map((d, di) => (
            <React.Fragment key={di}>
              <span className="heatmap-dow">{di % 2 === 1 ? d : ''}</span>
              {grid.map(week => {
                const cell = week[di];
                const lv = level(cell);
                const bg = cell.future ? 'transparent' : cell.rest && lv === 0 ? 'var(--blue-soft)' : HEAT_COLORS[lv];
                return (
                  <button key={cell.day} type="button" disabled={cell.future} tabIndex={cell.future ? -1 : 0}
                    onMouseEnter={() => !cell.future && setHover(cell)} onMouseLeave={() => setHover(null)}
                    onFocus={() => !cell.future && setHover(cell)} onBlur={() => setHover(null)}
                    aria-label={`${cell.label}: ${cell.wins} wins${cell.rest ? ', rest day' : ''}`}
                    className="heatmap-cell"
                    style={{ background: bg, outline: hover?.day === cell.day ? '2px solid var(--ink)' : 'none', outlineOffset: 1 }} />
                );
              })}
            </React.Fragment>
          ))}
        </div>
        </div>
        <aside className="border-t border-[var(--line)] pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <p className="eyebrow">{tr.chLastTwelve}</p>
          {totalWins === 0 && totalFocusHours === 0 ? (
            <div className="mt-2">
              <p className="text-[17px] leading-snug text-[var(--ink)]">{tr.chFirstSquare}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink2)]">{tr.chMapFills}</p>
            </div>
          ) : (
            <>
              <p className="display mono mt-2 text-[32px] leading-none"><AnimatedNumber value={totalWins} /><span className="ml-1.5 text-[14px] text-[var(--ink3)]">{tr.chWins}</span></p>
              <p className="mt-1 text-[13px] text-[var(--ink2)]">{tr.chAcross(activeDays)}</p>
              <dl className="mt-5 divide-y divide-[var(--line)] border-t border-[var(--line)]">
                <div className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[13px] text-[var(--ink2)]">{tr.chFocusTime}</dt><dd className="mono text-[13px] font-medium">{totalFocusHours}h</dd></div>
                <div className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[13px] text-[var(--ink2)]">{tr.chRestDays}</dt><dd className="mono text-[13px] font-medium">{restDays}</dd></div>
                {bestDay && <div className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[13px] text-[var(--ink2)]">{tr.chMostFreq}</dt><dd className="text-[13px] font-medium">{L(bestDay)}</dd></div>}
              </dl>
            </>
          )}
        </aside>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-[12px]">
        <span className="min-w-0 truncate text-[var(--ink2)]">
          {hover ? <><b className="font-semibold text-[var(--ink)]">{hover.label}</b> · {tr.chWinP(hover.wins)}{hover.focusMin ? ` · ${hover.focusMin}${tr.chMFocus}` : ''}{hover.rest ? ` · ${tr.chRestDay}` : ''}</>
                 : activeDays ? tr.chHover : tr.chFirstFill}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[var(--ink3)]">
          {tr.chLess} {HEAT_COLORS.map((c, i) => <span key={i} className="h-[10px] w-[10px] rounded-[3px]" style={{ background: c }} />)} {tr.chMore}
        </span>
      </div>
    </motion.div>
  );
}

/* trend chip */
export function TrendChip({ up, label, invert }: { up: boolean; label: string; invert?: boolean }) {
  const good = invert ? !up : up;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`mono inline-flex items-center gap-1 text-[11px] font-semibold ${good ? 'text-[var(--green)]' : 'text-[var(--red)]'}`}>
      <Icon className="w-3.5 h-3.5" />{label}
    </span>
  );
}
