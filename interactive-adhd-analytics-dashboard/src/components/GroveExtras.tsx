import { motion } from 'framer-motion';
import { Brain, Compass, Egg, Gift, Lock, Sparkles } from 'lucide-react';
import { ActivityEvent, DOMAINS, ENERGIES } from '../data/adhdData';
import { GROVE_PASS, passKey } from '../lib/game';
import { yearWrapped, type YearWrappedData, energyDomainMatrix, distractionRadar } from '../lib/insights';
import { AnimatedNumber, SPRING } from './Motion';

const ACCENTS = ['#E8601C', '#2E9D6B', '#2F6FE4', '#B79CFF', '#E58BB4', '#EFB73B'];
const PETS = ['Peppy the Puffin', 'Mochi the Seal', 'Comet the Snow Fox', 'Biscuit the Arctic Hare', 'Nimbus the Snowy Owl'];

export function GrovePassCard({ events, now, claimed, onClaim }: {
  events: ActivityEvent[]; now: number; claimed: Set<string>;
  onClaim: (tierIdx: number, reward: number, label: string) => void;
}) {
  const key = passKey(now);
  const d = new Date(now);
  const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const monthMin = events
    .filter(e => (e.type === 'focus' || e.type === 'bodydouble') && e.at >= monthStart)
    .reduce((s, e) => s + (e.value ?? 0), 0);
  const nextIdx = GROVE_PASS.findIndex(t => monthMin < t.min);
  const next = nextIdx === -1 ? null : GROVE_PASS[nextIdx];
  const monthLabel = d.toLocaleDateString([], { month: 'long' });

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Grove pass">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="eyebrow !text-[var(--accent)]">Grove pass · {monthLabel}</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight">A fresh ladder every month</h3>
          <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">Focus minutes add up all month. Claim each tier as you reach it.</p>
        </div>
        <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">
          <AnimatedNumber value={monthMin} /> min
        </span>
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {GROVE_PASS.map((t, i) => {
          const reached = monthMin >= t.min;
          const got = claimed.has(`pass:${key}:${i}`);
          return (
            <li key={t.label} className={`rounded-[14px] border p-3 ${reached && !got ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface2)]'}`}>
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-[var(--ink)]">{t.label}</span>
                {got ? <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> : reached ? <Gift className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Lock className="h-3.5 w-3.5 text-[var(--ink3)]" />}
              </div>
              <p className="mono mt-1 text-[11px] font-semibold text-[var(--ink3)]">{t.min} min · {t.reward} XP</p>
              {got ? (
                <p className="mt-2 text-[11px] font-bold text-[var(--green)]">Claimed ✓</p>
              ) : reached ? (
                <button type="button" onClick={() => onClaim(i, t.reward, t.label)}
                  className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[var(--accent)] px-2 py-1.5 text-[11px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-90">
                  Claim
                </button>
              ) : (
                <p className="mt-2 text-[11px] font-bold text-[var(--ink3)]">{t.min - monthMin} to go</p>
              )}
            </li>
          );
        })}
      </ol>
      {next && <p className="mt-3 text-[12px] font-semibold text-[var(--ink2)]">Next stop: {next.label} — {next.min - monthMin} focus minutes away.</p>}
    </motion.section>
  );
}

export function MysteryEggCard({ streak, claimed, onClaim, now }: {
  streak: number; claimed: boolean; onClaim: () => void; now: number;
}) {
  const ready = streak >= 7 && !claimed;
  const pet = PETS[Math.abs(Math.floor(now / (7 * 86400000))) % PETS.length];
  if (claimed) {
    return (
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Mystery pet">
        <p className="eyebrow !text-[var(--green)]">Hatched this week</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--green-soft)] text-2xl">🐧</span>
          <div>
            <p className="text-[15px] font-semibold text-[var(--ink)]">{pet} joined your crew</p>
            <p className="text-[12px] font-medium text-[var(--ink2)]">Keep a 7-day focus streak next week to hatch another.</p>
          </div>
        </div>
      </motion.section>
    );
  }
  if (!ready) {
    return (
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Mystery pet">
        <p className="eyebrow">Mystery egg</p>
        <p className="mt-2 text-[13px] font-medium text-[var(--ink2)]">Hold a 7-day focus streak and an egg appears here. {Math.max(0, 7 - streak)} more day{7 - streak === 1 ? '' : 's'} to go.</p>
      </motion.section>
    );
  }
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Mystery pet">
      <p className="eyebrow !text-[var(--accent)]">Mystery egg · ready</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <motion.span animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="grid h-14 w-14 place-items-center rounded-[16px] bg-[var(--accent-soft)] text-3xl"><Egg className="h-7 w-7 text-[var(--accent)]" /></motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[var(--ink)]">Something is tapping from inside…</p>
          <p className="text-[12px] font-medium text-[var(--ink2)]">Your {streak}-day streak earned a new friend.</p>
        </div>
        <button type="button" onClick={onClaim}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-90">
          Hatch it
        </button>
      </div>
    </motion.section>
  );
}

export function MatrixCard({ events }: { events: ActivityEvent[] }) {
  const cells = energyDomainMatrix(events, [...DOMAINS], [...ENERGIES]);
  const max = Math.max(1, ...cells.map(c => c.mins));
  const total = cells.reduce((s, c) => s + c.mins, 0);
  if (total === 0) return null;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Energy by domain">
      <p className="eyebrow !text-[var(--accent)]">Where your focus lives</p>
      <h3 className="mt-1 text-[17px] font-semibold tracking-tight">Domain × energy map</h3>
      <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">Darker squares are where your minutes actually go.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[440px] border-separate border-spacing-1">
          <thead>
            <tr>
              <th />
              {ENERGIES.map(en => <th key={en} className="pb-1 text-[10px] font-bold text-[var(--ink3)]">{en.split(' ')[0]}</th>)}
            </tr>
          </thead>
          <tbody>
            {DOMAINS.map(d => (
              <tr key={d}>
                <td className="pr-2 text-right text-[11px] font-bold text-[var(--ink2)]">{d}</td>
                {ENERGIES.map(en => {
                  const cell = cells.find(c => c.domain === d && c.energy === en);
                  const mins = cell?.mins ?? 0;
                  const a = mins / max;
                  return (
                    <td key={en} className="p-0">
                      <div title={`${d} · ${en}: ${mins} min`}
                        className="h-8 rounded-[8px] ring-1 ring-[var(--line)]"
                        style={{ background: mins ? `color-mix(in srgb, var(--accent) ${Math.round(14 + a * 78)}%, var(--surface2))` : 'var(--surface2)' }} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}

export function DistractionCard({ events, now }: { events: ActivityEvent[]; now: number }) {
  const r = distractionRadar(events, now);
  if (r.total === 0) return null;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5" aria-label="Distraction radar">
      <p className="eyebrow !text-[var(--accent)]">Distraction radar</p>
      <h3 className="mt-1 flex items-center gap-2 text-[17px] font-semibold tracking-tight"><Brain className="h-4 w-4 text-[var(--accent)]" /> You always came back</h3>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-[14px] bg-[var(--surface2)] p-3">
          <p className="display mono text-[22px] font-extrabold leading-none">{r.week}</p>
          <p className="mt-1 text-[11px] font-bold text-[var(--ink2)]">this week</p>
        </div>
        <div className="rounded-[14px] bg-[var(--surface2)] p-3">
          <p className="display mono text-[22px] font-extrabold leading-none">{r.perDay}</p>
          <p className="mt-1 text-[11px] font-bold text-[var(--ink2)]">per active day</p>
        </div>
        <div className="rounded-[14px] bg-[var(--surface2)] p-3">
          <p className="display mono text-[22px] font-extrabold leading-none">{r.topHour ?? '—'}</p>
          <p className="mt-1 text-[11px] font-bold text-[var(--ink2)]">most common hour</p>
        </div>
      </div>
      <p className="mt-3 text-[12px] font-semibold text-[var(--ink2)]">Every tap of “Mind wandered?” is logged here. Coming back is the whole skill — and you clearly have it.</p>
    </motion.section>
  );
}

export function YearWrappedCard({ events, now }: { events: ActivityEvent[]; now: number }) {
  const data: YearWrappedData = yearWrapped(events, now);
  if (data.totalMin === 0) return null;
  const max = Math.max(1, ...data.months.map(m => m.min));
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card overflow-hidden p-5" aria-label="Year wrapped">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="eyebrow !text-[var(--accent)]">Your year so far</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{new Date(now).getFullYear()} in focus</h3>
        </div>
        <Compass className="h-5 w-5 text-[var(--ink3)]" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { v: Math.round(data.totalMin / 60), label: 'hours focused', dec: 0 },
          { v: data.sessions, label: 'sessions' },
          { v: data.wins, label: 'wins finished' },
          { v: data.longestSession, label: 'longest session (min)' },
        ].map(s => (
          <div key={s.label} className="rounded-[14px] bg-[var(--surface2)] p-3">
            <p className="display mono text-[22px] font-extrabold leading-none"><AnimatedNumber value={s.v} decimals={s.dec ?? 0} /></p>
            <p className="mt-1 text-[11px] font-bold text-[var(--ink2)]">{s.label}</p>
          </div>
        ))}
      </div>
      {data.bestMonth && (
        <p className="mt-3 rounded-[14px] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[13px] font-bold text-[var(--accent)]">
          ✨ {data.bestMonth} was your strongest month — {Math.round(data.bestMonthMin / 60)} hours of focus.
        </p>
      )}
      <div className="mt-4 flex h-16 items-end gap-1.5">
        {data.months.map((m, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-t-[4px] bg-[var(--green)]/60 transition-[height] duration-500" style={{ height: `${Math.max(2, (m.min / max) * 100)}%` }} title={`${m.label}: ${m.min} min`} />
            <span className="text-[9px] font-bold text-[var(--ink3)]">{m.label}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

export const SHARE_ACCENT_POOL = ACCENTS;
