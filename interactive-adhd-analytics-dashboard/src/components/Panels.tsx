import { useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen, Check, Clock, Flame, Heart, Inbox, Plus, Trash2, Trophy, Wand2, Wind, Zap, type LucideIcon, LifeBuoy, Bell, } from 'lucide-react';
import { Anchor, ItemView, WeeklyReview } from '../data/adhdData';
import type { Badge, Insight, ProgressStats } from '../lib/analytics';
import type { MoodAction } from './Pieces';
import { AnimatedNumber, SPRING } from './Motion';
import { LogWinForm } from './Features';

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] active:scale-95';
const kicker = 'eyebrow';

/* ---------------- Today: goal ring, streak, rest day, up-next list ---------------- */
export function TodayCard({
  wins, goal, streak, best, restToday, todayOpen,
  onStart, onToggle, onShrink, onAdd, onToggleRest, inboxCount, onTriage, dateLabel, three, onLogWin, onStuck, onWindDown,
}: {
  wins: number; goal: number; streak: number; best: number; restToday: boolean; todayOpen: ItemView[];
  onStart: (item: ItemView) => void; onToggle: (id: string) => void; onShrink: (item: ItemView) => void;
  onAdd: () => void; onToggleRest: () => void; inboxCount: number; onTriage: () => void; dateLabel: string;
  three: ItemView[]; onLogWin: (title: string) => void; onStuck: (item: ItemView) => void; onWindDown: () => void;
}) {
  const [logOpen, setLogOpen] = useState(false);
  const pct = Math.min(1, wins / Math.max(1, goal));
  const left = Math.max(0, goal - wins);
  const shown = todayOpen.slice(0, 4);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 flex flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <p className="eyebrow">{dateLabel}</p>
        <p className="text-[13px] text-[var(--ink3)]">
          {streak > 0 && <span className="mr-3 inline-flex items-center gap-1 text-[var(--ink2)]"><Flame className="h-3.5 w-3.5 text-[var(--accent)]" /><AnimatedNumber value={streak} /> day{streak === 1 ? '' : 's'}</span>}
          <button type="button" onClick={onWindDown} className="mr-3 underline-offset-4 cursor-pointer transition-colors hover:text-[var(--ink)]">Plan tomorrow</button>
          <button type="button" onClick={onToggleRest} title={restToday ? 'End rest day' : 'Take a rest day. Protects your streak.'}
            className={`underline-offset-4 cursor-pointer transition-colors hover:text-[var(--ink)] ${restToday ? 'font-medium text-[var(--blue)]' : ''}`}>
            {restToday ? 'Resting today' : 'Rest day'}
          </button>
        </p>
      </div>

      <div data-tour="today" className="mt-4 flex items-center gap-6">
        <div className="relative w-[104px] h-[104px] shrink-0">
          <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
            <circle cx="66" cy="66" r={RING_R} fill="none" stroke="var(--surface2)" strokeWidth="10" />
            <motion.circle cx="66" cy="66" r={RING_R} fill="none" stroke={restToday ? 'var(--blue)' : 'var(--accent)'} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={RING_C} initial={{ strokeDashoffset: RING_C }} animate={{ strokeDashoffset: RING_C * (1 - (restToday ? 1 : pct)) }} transition={{ type: 'spring', duration: 0.6, bounce: 0 }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="display mono text-[30px] leading-none"><AnimatedNumber value={wins} /><span className="text-[15px] text-[var(--ink3)]">/{goal}</span></span>
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="text-[17px] leading-tight">
            {restToday ? 'Resting today.' : left === 0 ? 'Goal reached.' : `${left} more win${left === 1 ? '' : 's'} to go.`}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink2)]">
            {restToday ? 'Your streak is safe while you recharge.' : left === 0 ? 'Anything else today is a bonus.' : 'Small and daily beats big and rare.'}
          </p>
          {best > 1 && <p className="mt-1.5 text-[12px] text-[var(--ink3)]">Best streak {best} days</p>}
        </div>
      </div>

      {three.length > 0 && (
        <div className="mt-5" data-testid="todays-three">
          <div className="flex items-baseline justify-between gap-2">
            <p className="eyebrow">Today’s three</p>
            <span className="text-[11px] text-[var(--ink3)]">{3 - three.length > 0 ? `${3 - three.length} spot${3 - three.length === 1 ? '' : 's'} left` : 'That is enough for today'}</span>
          </div>
          <ul className="mt-2 space-y-1.5">
            {three.map(v => (
              <li key={v.id} className="flex items-center gap-2.5 rounded-[14px] border border-[var(--yellow)] bg-[var(--yellow-soft)] px-3 py-2.5">
                <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => onToggle(v.id)} aria-label={`Done: ${v.title}`}
                  className="group flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--surface3)] bg-[var(--surface)] cursor-pointer hover:border-[var(--accent)]">
                  <Check className="h-3.5 w-3.5 text-transparent group-hover:text-[var(--accent)]" strokeWidth={3.5} />
                </motion.button>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{v.title}</span>
                <span className="mono text-[11px] text-[var(--ink3)]">{v.timeEstimateMin}m</span>
                {(v.stale || v.late) && (
                  <button type="button" onClick={() => onStuck(v)} title="Why does this feel stuck?" aria-label="Why does this feel stuck?" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink3)] hover:bg-[var(--surface)] hover:text-[var(--accent)] cursor-pointer">
                    <LifeBuoy className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <p className="eyebrow">Up next</p>
        {shown.length === 0 ? (
          <div className="mt-2 rounded-[14px] bg-[var(--surface2)] p-4">
            <p className="text-sm font-medium">Nothing planned for today.</p>
            <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">Add one small goal. One is enough to start.</p>
            <button type="button" onClick={onAdd} className={`${primary} mt-3 px-4 py-2 text-[13px]`}>
              <Plus className="w-4 h-4" strokeWidth={3} /> Add a goal
            </button>
          </div>
        ) : (
          <div className="mt-2 space-y-1.5">
            {shown.map(v => (
              <motion.div key={v.id} layout className="flex items-center gap-2.5 rounded-[14px] bg-[var(--surface2)] px-3 py-2.5">
                <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => onToggle(v.id)} aria-label={`Done: ${v.title}`}
                  className={`group w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${v.late ? 'border-[var(--red)] bg-[var(--red-soft)]' : 'border-[var(--surface3)] bg-[var(--surface)] hover:border-[var(--accent)]'}`}>
                  <Check className={`w-3.5 h-3.5 ${v.late ? 'text-[var(--red)]' : 'text-transparent group-hover:text-[var(--accent)]'}`} strokeWidth={3.5} />
                </motion.button>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{v.title}</span>
                  <span className="mono text-[11px] font-bold text-[var(--ink3)]">{v.late ? 'past its day · ' : ''}{v.timeEstimateMin}m · {v.energy}</span>
                </span>
                {v.timeEstimateMin > 5 && (
                  <button type="button" onClick={() => onShrink(v)} title="Too big? Shrink to a 5-min micro-step"
                    className="w-7 h-7 shrink-0 rounded-full bg-[var(--surface)] text-[#A855F7] hover:bg-[#A855F7] hover:text-white flex items-center justify-center cursor-pointer transition-colors">
                    <Wand2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {(v.stale || v.late) && (
                  <button type="button" onClick={() => onStuck(v)} title="Why does this feel stuck?" aria-label="Why does this feel stuck?" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink3)] hover:text-[var(--accent)] cursor-pointer transition-colors">
                    <LifeBuoy className="h-3.5 w-3.5" />
                  </button>
                )}
              </motion.div>
            ))}
            {todayOpen.length > shown.length && (
              <p className="px-1 pt-1 text-xs font-bold text-[var(--ink3)]">+{todayOpen.length - shown.length} more in the list below</p>
            )}
            {todayOpen.length > 5 && (
              <p className="px-1 pt-1 text-xs font-bold text-[var(--ink2)]">That is {todayOpen.length} goals, more than most days hold. Moving two to tomorrow is allowed.</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-auto pt-5">
        {logOpen && <LogWinForm onLog={t => { onLogWin(t); setLogOpen(false); }} onCancel={() => setLogOpen(false)} />}
        <div className="flex flex-wrap items-center gap-2">
        {todayOpen[0] && (
          <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={() => onStart(todayOpen[0])} className={`${primary} cta-glow`}>
            <Flame className="w-4 h-4" /> Start next goal
          </motion.button>
        )}
        {inboxCount > 0 && (
          <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={onTriage} className={ghost}>
            <Inbox className="w-4 h-4" /> Inbox {inboxCount}
          </motion.button>
        )}
        <button type="button" onClick={() => setLogOpen(o => !o)} title="Did something that wasn't on the list? Count it." className={`${ghost} ${logOpen ? 'text-[var(--ink)]' : ''}`}>
            <Plus className="w-4 h-4" strokeWidth={3} /> Log a win
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ---------------- Daily anchors: one-minute routines ---------------- */
export function AnchorsCard({ anchors, doneIds, streaks, onToggle, onAdd, onRemove, onRemind }: {
  anchors: Anchor[]; doneIds: Set<string>; streaks: Record<string, number>;
  onToggle: (id: string) => void; onAdd: (title: string) => void; onRemove: (id: string) => void; onRemind: (id: string, time: string | null) => void;
}) {
  const [draft, setDraft] = useState('');
  const [remindFor, setRemindFor] = useState<string | null>(null);
  const done = anchors.filter(a => doneIds.has(a.id)).length;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    onAdd(t);
    setDraft('');
  };
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }} className="card p-4 sm:p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={kicker}>One-minute routines</p>
          <h3 className="mt-1 text-[17px] leading-tight">Daily anchors</h3>
        </div>
        <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">{done}/{anchors.length}</span>
      </div>

      <div className="mt-4 space-y-1.5">
        {anchors.length === 0 && (
          <p className="rounded-[14px] bg-[var(--surface2)] p-4 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
            Anchors are tiny things you want to do every day: meds, water, a short walk. Add your first below.
          </p>
        )}
        {anchors.map(a => {
          const isDone = doneIds.has(a.id);
          const s = streaks[a.id] ?? 0;
          return (
            <div key={a.id}>
            <motion.div layout className="group flex items-center gap-3 rounded-[14px] bg-[var(--surface2)] px-3 py-2.5">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: a.color }} />
              <span className={`min-w-0 flex-1 truncate text-sm font-medium transition-all ${isDone ? 'line-through text-[var(--ink2)]' : ''}`}>{a.title}</span>
              {s > 1 && <span className="mono text-[11px] font-semibold text-[var(--accent)]">{s}d</span>}
              <button type="button" onClick={() => setRemindFor(remindFor === a.id ? null : a.id)} aria-label={`Daily reminder for ${a.title}`} aria-pressed={!!a.remindAt} title={a.remindAt ? `Nudges at ${a.remindAt}` : 'Set a daily reminder'}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full cursor-pointer transition-all ${a.remindAt ? 'text-[var(--accent)]' : 'text-[var(--ink3)] opacity-40 group-hover:opacity-100 hover:text-[var(--ink)] focus:opacity-100'}`}>
                <Bell className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => onRemove(a.id)} aria-label={`Remove anchor ${a.title}`}
                className="w-7 h-7 rounded-full text-[var(--ink3)] hover:bg-[var(--surface3)] hover:text-[var(--red)] opacity-40 group-hover:opacity-100 focus:opacity-100 cursor-pointer transition-all">
                <Trash2 className="w-3.5 h-3.5 mx-auto" />
              </button>
              <motion.button type="button" whileTap={{ scale: 0.82 }} onClick={() => onToggle(a.id)} aria-label={isDone ? `Undo ${a.title}` : `Done: ${a.title}`}
                className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-all ${isDone ? 'check-pop bg-[var(--green)] text-white' : 'bg-[var(--surface)] border-2 border-[var(--surface3)] hover:border-[var(--accent)]'}`}>
                <Check className="w-4 h-4" strokeWidth={3.5} />
              </motion.button>
            </motion.div>
            {remindFor === a.id && (
              <div className="fade mt-1 flex items-center gap-2 rounded-[14px] bg-[var(--surface2)] px-3 py-2">
                <label htmlFor={`remind-${a.id}`} className="text-xs font-medium text-[var(--ink2)]">Nudge me daily at</label>
                <input id={`remind-${a.id}`} type="time" value={a.remindAt ?? ''} onChange={e => onRemind(a.id, e.target.value || null)}
                  className="rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] outline-none cursor-pointer focus-visible:border-[var(--accent)]" />
                {a.remindAt && <button type="button" onClick={() => onRemind(a.id, null)} className="text-xs font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">Clear</button>}
              </div>
            )}
            </div>
          );
        })}
      </div>

      <form onSubmit={submit} className="mt-auto pt-4">
        <div className="flex items-center gap-2 rounded-full bg-[var(--surface2)] p-1.5 pl-4">
          <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Add an anchor" maxLength={60}
            className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-bold placeholder:text-[var(--ink3)]" />
          <button type="submit" disabled={!draft.trim()} className={`${primary} px-4 py-2 text-[13px] disabled:opacity-40 disabled:cursor-not-allowed`}>
            <Plus className="w-4 h-4" strokeWidth={3} /> Add
          </button>
        </div>
      </form>
    </motion.div>
  );
}

/* ---------------- Mood check-in ---------------- */
const MOODS: Array<{ label: string; color: string; hint: string; action: MoodAction; cta: string }> = [
  { label: 'Rough', color: '#E07A7A', hint: 'Low spoons today. One 5-minute win counts. Pick the tiniest thing.', action: 'quick', cta: 'Show 5-minute wins' },
  { label: 'Meh', color: '#EDA463', hint: 'Momentum is low. A short timer with one task usually gets it moving.', action: 'calm', cta: 'Start a short timer' },
  { label: 'Okay', color: '#EFC45A', hint: 'Steady. Clear the gentle nudges first. They are smaller than they look.', action: 'nudge', cta: 'Show what needs a nudge' },
  { label: 'Good', color: '#8FCB8A', hint: 'Nice. Start the next goal while it feels easy.', action: 'next', cta: 'Start next goal' },
  { label: 'Great', color: '#4DAE86', hint: 'A strong window. Take the hardest goal on your list.', action: 'focus', cta: 'Show open goals' },
];

function MoodFace({ color, mood, small }: { color: string; mood: number; small?: boolean }) {
  const mouth = [
    'M8 16.2c1.3-1.6 2.6-1.6 3.6-.6 1 1 2.3 1 3.4 0',
    'M8 15.8c1.6-1 3.6-1 5.2 0',
    'M8 15.8h5.2',
    'M7.8 15.2c1.4 1.7 3.6 1.7 5 0',
    'M7.4 14.8c1.6 2.6 5 2.6 6.6 0',
  ][mood];
  const low = mood === 0;
  return (
    <svg viewBox="0 0 22 22" className={small ? 'w-5 h-5' : 'w-10 h-10 sm:w-11 sm:h-11'} aria-hidden>
      <circle cx="11" cy="11" r="10" fill={color} />
      {low ? (
        <path d="M6.6 9l1.6-1.2M15.4 9l-1.6-1.2" stroke="#3A2A20" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="7.6" cy="8.8" r="1.3" fill="#3A2A20" />
          <circle cx="14.4" cy="8.8" r="1.3" fill="#3A2A20" />
        </>
      )}
      <path d={mouth} stroke="#3A2A20" strokeWidth="1.7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function MoodPanel({ mood, week, onMood, onAction }: {
  mood: number | null; week: Array<{ day: number; mood: number | null }>;
  onMood: (i: number) => void; onAction: (a: MoodAction) => void;
}) {
  const sel = mood !== null ? MOODS[mood] : null;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 }} className="card p-4 sm:p-5 flex flex-col">
      <p className={kicker}>Check in</p>
      <h3 className="mt-1 text-[17px] leading-tight">How are you feeling?</h3>

      <div className="mt-4 flex items-start justify-between gap-1">
        {MOODS.map((m, i) => (
          <motion.button key={m.label} type="button" whileTap={{ scale: 0.92 }} onClick={() => onMood(i)} title={m.label}
            className={`flex flex-col items-center gap-1.5 cursor-pointer transition-opacity ${mood === i ? 'scale-110 opacity-100' : 'opacity-80 hover:opacity-100'}`}>
            <span className={`rounded-full p-1 transition-all ${mood === i ? 'bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]' : ''}`}>
              <MoodFace color={m.color} mood={i} />
            </span>
            <span className={`text-[11px] font-medium ${mood === i ? 'text-[var(--ink)]' : 'text-[var(--ink3)]'}`}>{m.label}</span>
          </motion.button>
        ))}
      </div>

      <div className="mt-4 min-h-[104px]">
        {sel ? (
          <motion.div key={mood} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-[14px] bg-[var(--yellow-soft)] p-3.5">
            <p className="text-[13px] font-bold leading-relaxed text-[var(--ink)]">{sel.hint}</p>
            <button type="button" onClick={() => onAction(sel.action)} className="mt-2.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-90">
              {sel.cta} →
            </button>
          </motion.div>
        ) : (
          <p className="rounded-[14px] bg-[var(--surface2)] p-3.5 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
            Tap a face. It is saved, and after a few days flow. shows how your mood and your wins line up.
          </p>
        )}
      </div>

      <div className="mt-auto pt-4">
        <p className={kicker}>Last 7 days</p>
        <div className="mt-2 flex items-start justify-between gap-1">
          {week.map((d, i) => (
            <div key={d.day} className="flex flex-col items-center gap-1">
              <span className={`w-7 h-7 rounded-full flex items-center justify-center ${d.mood === null ? 'border-2 border-dashed border-[var(--surface3)]' : ''}`}
                style={d.mood === null ? undefined : { background: MOODS[d.mood].color }}>
                {d.mood !== null && <MoodFace color={MOODS[d.mood].color} mood={d.mood} small />}
              </span>
              <span className="text-[10px] font-medium text-[var(--ink3)]">
                {i === 6 ? 'Today' : new Date(d.day).toLocaleDateString('en-US', { weekday: 'narrow' })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ---------------- Insights + Weekly Review trigger ---------------- */
export function InsightsCard({ insights, wins, onGo, onReview }: {
  insights: Insight[]; wins: number; onGo: (go: 'late' | 'triage') => void; onReview: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5 flex flex-col">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="eyebrow">From your own data</p>
          <h3 className="mt-1.5 text-[22px] leading-tight">What flow. noticed</h3>
        </div>
        <button type="button" onClick={onReview} className="shrink-0 rounded-full border border-[var(--line-strong)] px-4 py-2 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-colors hover:border-[var(--ink3)] hover:text-[var(--ink)]">Weekly review</button>
      </div>

      {insights.length === 0 ? (
        <div className="mt-5">
          <p className="text-[14px] leading-relaxed text-[var(--ink2)]">Insights appear once there is enough to see a pattern. Three things flow. will look for first:</p>
          <ul className="mt-3 space-y-1.5 text-[14px] text-[var(--ink2)]">
            <li>Your best hour to get things done</li>
            <li>How much longer things really take than you estimate</li>
            <li>Which weekday you finish the most on</li>
          </ul>
          <div className="mt-5">
            <div className="flex items-center justify-between text-[12px] text-[var(--ink3)]"><span>First insight</span><span>{Math.min(wins, 6)} of 6 wins</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface3)]"><div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${Math.min(100, (wins / 6) * 100)}%` }} /></div>
          </div>
        </div>
      ) : (
        <ol className="mt-4 divide-y divide-[var(--line)]">
          {insights.map((ins, i) => (
            <li key={ins.kind} className="flex gap-4 py-3.5">
              <span className="display mono w-5 shrink-0 text-[18px] leading-none text-[var(--accent)]">{i + 1}</span>
              <div className="min-w-0">
                <p className="text-[15px] leading-snug text-[var(--ink)]">{ins.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--ink2)]">{ins.body}</p>
                {ins.action && (
                  <button type="button" onClick={() => onGo(ins.action?.go ?? 'late')} className="mt-1.5 text-[13px] font-medium text-[var(--accent)] underline-offset-4 hover:underline cursor-pointer">{ins.action.label}</button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </motion.div>
  );
}

/* ---------------- Me-Time illustrated card + Breathe launch ---------------- */
export function MeTimeBreatheCard({ image, onBreathe, onReview }: { image: string; onBreathe: () => void; onReview: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="relative rounded-[20px] overflow-hidden min-h-[300px] flex flex-col justify-between bg-[#E8601C]">
      <img src={image} alt="Pip meditating peacefully" className="absolute inset-0 w-full h-full object-cover object-[center_70%]" />
      <div className="relative p-5 bg-gradient-to-b from-black/40 via-black/15 to-transparent">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/95">#Always remember</p>
        <p className="mt-1 text-[23px] leading-[1.1] font-semibold text-white">Make me-time<br />a priority</p>
      </div>
      <div className="relative p-4 bg-gradient-to-t from-black/55 via-black/25 to-transparent flex flex-wrap gap-2">
        <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={onBreathe}
          className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#2A2018] px-4 py-2 text-xs font-semibold cursor-pointer">
          <Wind className="w-3.5 h-3.5 text-[#2BB673]" /> 1-min breather
        </motion.button>
        <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={onReview}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/90 text-[#2A2018] px-4 py-2 text-xs font-semibold cursor-pointer">
          <BookOpen className="w-3.5 h-3.5 text-[#FF6B2C]" /> Weekly review
        </motion.button>
      </div>
    </motion.div>
  );
}

/* ---------------- Real XP, Pip Rank, Badges & Weekly Reviews archive ---------------- */
const BADGE_ICON: Record<Badge['icon'], LucideIcon> = {
  trophy: Trophy, flame: Flame, zap: Zap, clock: Clock, wand: Wand2, heart: Heart, inbox: Inbox, book: BookOpen,
};

export function BadgesAndLevelCard({ progress, reviews, onReview }: {
  progress: ProgressStats; reviews: WeeklyReview[]; onReview: () => void;
}) {
  const unlocked = progress.badges.filter(b => b.unlocked).length;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="eyebrow">Flight log</p>
          <h2 className="mt-1.5 text-[22px] leading-tight">Level {progress.level} · {progress.rank}</h2>
          <p className="mt-1 text-[13px] text-[var(--ink3)]">Earned only from things you actually did. Nothing here is guessed.</p>
        </div>
        <p className="display mono text-[28px] leading-none"><AnimatedNumber value={progress.xp} /> <span className="text-[14px] text-[var(--ink3)]">XP</span></p>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-[12px] text-[var(--ink3)]">
          <span>{progress.xpInLevel} / {progress.xpForNext} XP to level {progress.level + 1}</span>
          <span>{unlocked} of {progress.badges.length} badges</span>
        </div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface3)] ring-1 ring-[var(--line)]"><div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${Math.max(2, progress.pct)}%` }} /></div>
      </div>

      <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">
        {progress.badges.map(b => {
          const Icon = BADGE_ICON[b.icon];
          return (
            <li key={b.id} className="flex items-center gap-3 border-t border-[var(--line)] py-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${b.unlocked ? 'border-[var(--accent)] bg-[var(--accent)] text-white' : 'border-[var(--line-strong)] text-[var(--ink3)]'}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[14px] ${b.unlocked ? 'font-semibold text-[var(--ink)]' : 'font-medium text-[var(--ink2)]'}`}>{b.title}</p>
                <p className="truncate text-[12px] text-[var(--ink3)]">{b.desc}</p>
              </div>
              {!b.unlocked && <span className="mono shrink-0 text-[12px] text-[var(--ink3)]">{b.current}/{b.target}</span>}
              {b.unlocked && <span className="shrink-0 text-[12px] font-medium text-[var(--green)]">Earned</span>}
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
        <div>
          <p className="text-[14px] font-medium text-[var(--ink)]">Weekly reviews <span className="text-[var(--ink3)]">· {reviews.length} saved</span></p>
          <p className="mt-0.5 text-[12px] text-[var(--ink3)]">Two minutes on Sunday. Helps your brain remember what went right.</p>
        </div>
        <button type="button" onClick={onReview} className="shrink-0 rounded-full border border-[var(--line-strong)] px-4 py-2 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-colors hover:border-[var(--ink3)] hover:text-[var(--ink)]">New review</button>
      </div>
      {reviews.length > 0 && (
        <ul className="mt-3 space-y-2">
          {reviews.slice(0, 3).map(r => (
            <li key={r.id} className="rounded-[14px] bg-[var(--surface2)] px-4 py-3">
              <p className="mono text-[11px] text-[var(--ink3)]">Week of {new Date(r.weekStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {r.winsCount} wins · {Math.round((r.focusMinutes / 60) * 10) / 10}h focus</p>
              <p className="mt-1 text-[14px] leading-snug text-[var(--ink)]">{r.wentWell}</p>
              {r.nextFocus && <p className="mt-0.5 text-[12px] text-[var(--ink2)]">Next focus: {r.nextFocus}</p>}
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

/* ---------------- Friendly empty state used in place of a chart ---------------- */
export function EmptyChart({ kicker: k, title, body, children }: { kicker: string; title: string; body: string; children?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="card p-4 sm:p-5 h-full min-h-[190px] flex flex-col justify-center">
      <p className={kicker}>{k}</p>
      <h3 className="mt-1 text-[19px] font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm font-bold leading-relaxed text-[var(--ink2)]">{body}</p>
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </motion.div>
  );
}
