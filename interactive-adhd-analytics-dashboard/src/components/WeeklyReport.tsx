import { motion } from 'framer-motion';
import { Printer, X } from 'lucide-react';
import { Anchor, HealthLog, ItemView, ActivityEvent, DAY } from '../data/adhdData';
import { habitStats, startOfWeek } from '../lib/analytics';
import { EXIT, SPRING } from './Motion';

const DAY_MS = DAY;

export interface ReportData {
  weekStart: number;
  wins: number;
  focusMin: number;
  notes: number;
  anchorCheckins: number;
  bestHabit: { title: string; streak: number } | null;
  streak: number;
  bestStreak: number;
  waterAvg: number | null;
  sleepAvg: number | null;
  moveAvg: number | null;
  moods: number[];
  topWins: string[];
  badges: { title: string; unlocked: boolean }[];
  name: string;
}

export function buildReportData(events: ActivityEvent[], items: ItemView[], anchors: Anchor[], health: HealthLog[], now: number, badges: { title: string; unlocked: boolean }[], streak: number, bestStreak: number, name: string): ReportData {
  const from = startOfWeek(now);
  const to = from + 7 * DAY_MS;
  const inWeek = events.filter(e => e.at >= from && e.at < to);
  const wins = inWeek.filter(e => e.type === 'completed');
  const focusMin = inWeek.filter(e => e.type === 'focus' || e.type === 'bodydouble').reduce((s, e) => s + (e.value ?? 0), 0);
  const notes = inWeek.filter(e => e.type === 'created' && e.itemType === 'note').length;
  const anchorCheckins = inWeek.filter(e => e.type === 'habit').length;

  const stats = habitStats(events, anchors, now).byRef;
  let bestHabit: ReportData['bestHabit'] = null;
  for (const a of anchors) {
    const s = stats[a.id];
    if (s && (!bestHabit || s.current > bestHabit.streak)) bestHabit = { title: a.title, streak: s.current };
  }

  const weekLogs = health.filter(h => h.day >= from && h.day < to);
  const avg = (vals: (number | null)[]) => {
    const got = vals.filter((v): v is number => typeof v === 'number');
    return got.length ? got.reduce((s, v) => s + v, 0) / got.length : null;
  };
  const waterAvg = avg(weekLogs.map(h => h.water));
  const sleepAvg = avg(weekLogs.map(h => h.sleepHours));
  const moveAvg = avg(weekLogs.map(h => h.moveMin));
  const moods = inWeek.filter(e => e.type === 'mood').map(e => e.value ?? 0);

  const doneIds = new Set(wins.map(e => e.itemId).filter((x): x is string => typeof x === 'string'));
  const topWins = items.filter(i => doneIds.has(i.id)).slice(0, 6).map(i => i.title);

  return {
    weekStart: from, wins: wins.length, focusMin, notes, anchorCheckins, bestHabit, streak, bestStreak,
    waterAvg, sleepAvg, moveAvg, moods, topWins, badges, name,
  };
}

const fmtDay = (ts: number) => new Date(ts).toLocaleDateString([], { month: 'long', day: 'numeric' });

export function WeeklyReport({ data, onClose }: { data: ReportData; onClose: () => void }) {
  if (!data) return null;
  const moodAvg = data.moods.length ? data.moods.reduce((s, m) => s + m, 0) / data.moods.length : null;
  const MOOD_LABELS = ['Rough', 'Meh', 'Okay', 'Good', 'Great'];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}
      className="fixed inset-0 z-50 overflow-y-auto bg-[rgba(34,27,22,0.42)] p-4 sm:p-8 print:static print:bg-none print:p-0" onClick={onClose}>
      <div className="mx-auto max-w-[720px]">
        <div className="mb-3 flex justify-end gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 text-[13px] font-semibold text-[var(--bg)] cursor-pointer hover:opacity-90"><Printer className="h-4 w-4" /> Save as PDF</button>
          <button type="button" onClick={onClose} aria-label="Close report" className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink2)] cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, transition: EXIT }} transition={SPRING} onClick={e => e.stopPropagation()}
          className="print-area rounded-[24px] bg-[var(--bg)] p-6 sm:p-10 shadow-xl print:rounded-none print:shadow-none">
          <p className="eyebrow">flow. weekly report</p>
          <h2 className="mt-2 text-[30px] leading-tight">Week of {fmtDay(data.weekStart)}</h2>
          <p className="mt-1 text-[13px] font-bold text-[var(--ink3)]">Made from your own logged data · {data.name ? `for ${data.name}` : 'private on this device'}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Wins finished', value: String(data.wins) },
              { label: 'Focus time', value: `${(data.focusMin / 60).toFixed(1)}h` },
              { label: 'Notes captured', value: String(data.notes) },
              { label: 'Anchor check-ins', value: String(data.anchorCheckins) },
            ].map(k => (
              <div key={k.label} className="rounded-[16px] bg-[var(--surface2)] p-4">
                <p className="mono text-[24px] font-semibold leading-none">{k.value}</p>
                <p className="mt-1.5 text-[11px] font-bold text-[var(--ink3)]">{k.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[16px] bg-[var(--surface2)] p-4">
              <p className="text-[13px] font-semibold">Rhythm</p>
              <ul className="mt-2 space-y-1 text-[12px] font-bold text-[var(--ink2)]">
                <li>Current win streak: <b>{data.streak} day{data.streak === 1 ? '' : 's'}</b></li>
                <li>Best streak so far: <b>{data.bestStreak} days</b></li>
                {data.bestHabit && <li>Strongest habit: <b>{data.bestHabit.title}</b> · {data.bestHabit.streak}d</li>}
                {moodAvg !== null && <li>Average mood: <b>{MOOD_LABELS[Math.max(0, Math.min(4, Math.round(moodAvg)))]}</b></li>}
              </ul>
            </div>
            <div className="rounded-[16px] bg-[var(--surface2)] p-4">
              <p className="text-[13px] font-semibold">Health averages this week</p>
              <ul className="mt-2 space-y-1 text-[12px] font-bold text-[var(--ink2)]">
                <li>Water: <b>{data.waterAvg !== null ? `${data.waterAvg.toFixed(1)} glasses/day` : 'not logged'}</b></li>
                <li>Sleep: <b>{data.sleepAvg !== null ? `${data.sleepAvg.toFixed(1)} h/night` : 'not logged'}</b></li>
                <li>Movement: <b>{data.moveAvg !== null ? `${Math.round(data.moveAvg)} min/day` : 'not logged'}</b></li>
              </ul>
            </div>
          </div>

          {data.topWins.length > 0 && (
            <div className="mt-6">
              <p className="text-[13px] font-semibold">Wins you shipped</p>
              <ul className="mt-2 space-y-1">
                {data.topWins.map((t, i) => <li key={i} className="text-[13px] font-medium text-[var(--ink2)]">✓ {t}</li>)}
              </ul>
            </div>
          )}

          <div className="mt-6">
            <p className="text-[13px] font-semibold">Badges</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.badges.map(b => (
                <span key={b.title} className={`rounded-full px-3 py-1 text-[11px] font-bold ${b.unlocked ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--surface2)] text-[var(--ink3)]'}`}>{b.unlocked ? '★' : '☆'} {b.title}</span>
              ))}
            </div>
          </div>

          <p className="mt-8 border-t border-[var(--line)] pt-4 text-[11px] font-bold text-[var(--ink3)]">
            Generated locally by flow. — nothing left your device. Take the wins seriously, the misses kindly.
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
