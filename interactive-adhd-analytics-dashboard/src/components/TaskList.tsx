import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown, ArrowUp, ArrowUpDown, BellRing, CalendarPlus, Check, ChevronDown, Clock, Inbox,
  Play, Repeat, Search, Tag, Trash2, Wand2, X,
  Star, LifeBuoy,
} from 'lucide-react';
import {
  EnergyLevel, ItemView, Plan, REPEATS, RepeatFreq, SanctuaryItem,
  endOfDay, suggestMicroStarters, tagColor,
} from '../data/adhdData';
import { fmtHour } from '../lib/analytics';
import { gcalAllDayUrl, gcalTimedUrl, openGcal } from '../lib/gcal';
import { uid } from '../db/db';
import { EnergyDots, IconCircle, domainColor } from './Pieces';
import { TimeBudget } from './Features';
import { useT, domainLabel, energyLabel, translateDue, translateRepeat, translateMicro, translateAge } from '../lib/i18n';

export type TaskTab = 'all' | 'today' | 'three' | 'todo' | 'inbox' | 'note' | 'quick_wins' | 'nudge' | 'repeating';
type SortId = 'smart' | 'newest' | 'title' | 'area' | 'energy' | 'time';

const ENERGY_RANK: Record<EnergyLevel, number> = { 'Low Spoon': 1, 'Medium Flow': 2, 'High Focus': 3 };
const TABS: Array<{ id: TaskTab; key: string }> = [
  { id: 'all', key: 'tabAll' }, { id: 'today', key: 'tabToday' }, { id: 'three', key: 'tabThree' }, { id: 'todo', key: 'tabGoals' },
  { id: 'repeating', key: 'tabRepeating' }, { id: 'inbox', key: 'tabInbox' },
  { id: 'note', key: 'tabNotes' }, { id: 'quick_wins', key: 'tabQuickWins' }, { id: 'nudge', key: 'tabNudge' },
];
const SORTS: Array<{ id: SortId; key: string }> = [
  { id: 'smart', key: 'sortSmart' }, { id: 'newest', key: 'sortNewest' }, { id: 'title', key: 'sortTitle' },
  { id: 'area', key: 'sortArea' }, { id: 'energy', key: 'sortEnergy' }, { id: 'time', key: 'sortTime' },
];
const PLANS: Array<{ id: Plan; key: string }> = [{ id: 'today', key: 'todayPlan' }, { id: 'tomorrow', key: 'tomorrowPlan' }, { id: 'someday', key: 'somedayPlan' }];
const SCHEDULE_HOURS = Array.from({ length: 15 }, (_, i) => i + 8);
const label = 'eyebrow';
const inline = 'mt-1 w-full rounded-[10px] border-2 border-transparent bg-[var(--surface)] px-3 py-2 text-sm font-medium outline-none transition-all focus:border-[var(--accent)]/50';

function ShrinkStarter({ starter, onPick }: { starter: string; onPick: () => void }) {
  const t = useT();
  return (
    <button type="button" onClick={onPick}
      className="rounded-full bg-[var(--surface)] border border-[#A855F7]/30 px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[#A855F7] hover:text-white cursor-pointer transition-colors text-left">
      {translateMicro(t, starter)}
    </button>
  );
}

function rank(v: ItemView, eod: number): number {
  if (v.status === 'Completed') return 6;
  if (v.type === 'note') return v.status === 'Brain Dump' ? 3 : 5;
  if (v.late) return 0;
  if (v.dueAt !== null && v.dueAt <= eod) return 1;
  if (v.dueAt !== null) return 2;
  return 4;
}

function matches(v: ItemView, t: TaskTab, eod: number): boolean {
  if (t === 'three') return !!v.starred && v.status !== 'Completed';
  if (t === 'todo') return v.type === 'todo';
  if (t === 'note') return v.type === 'note';
  if (t === 'inbox') return v.status === 'Brain Dump';
  if (t === 'quick_wins') return v.type === 'todo' && v.status !== 'Completed' && v.timeEstimateMin <= 15;
  if (t === 'nudge') return v.stale && v.status !== 'Completed';
  if (t === 'today') return v.type === 'todo' && v.status !== 'Completed' && v.dueAt !== null && v.dueAt <= eod;
  if (t === 'repeating') return v.type === 'todo' && !!v.repeat && v.repeat !== 'none';
  return true;
}

export function TaskList({
  items, tab, onTab, query, onQuery, activeTag, onTag, timeBudget, onTimeBudget, onStar, onStuck,
  onToggleComplete, onConvert, onFocus, onDelete, onPlan, onPatch, onShrink, onRemind,
  inboxCount, onTriage, isDark,
}: {
  items: ItemView[]; tab: TaskTab; onTab: (t: TaskTab) => void;
  query: string; onQuery: (q: string) => void;
  activeTag: string | null; onTag: (tag: string | null) => void;
  timeBudget: number | null; onTimeBudget: (minutes: number | null) => void; onStar: (id: string) => void; onStuck: (item: ItemView) => void;
  onToggleComplete: (id: string) => void; onConvert: (id: string) => void;
  onFocus: (item: ItemView) => void; onDelete: (id: string) => void;
  onPlan: (id: string, plan: Plan) => void; onPatch: (id: string, patch: Partial<SanctuaryItem>) => void;
  onShrink: (id: string, starter: string) => void; onRemind: (id: string, minutesFromNow: number | null) => void;
  inboxCount: number; onTriage: () => void; isDark: boolean;
}) {
  const [sort, setSort] = useState<SortId>('smart');
  const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const [openId, setOpenId] = useState<string | null>(null);
  const [shrinkId, setShrinkId] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [tagDraft, setTagDraft] = useState<Record<string, string>>({});
  const t = useT();

  useEffect(() => { setLimit(10); }, [tab, query, activeTag, timeBudget]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of items) for (const t of it.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [items]);

  const tabCounts = useMemo(() => {
    const eod = endOfDay(Date.now());
    const out: Partial<Record<TaskTab, number>> = {};
    for (const t of TABS) out[t.id] = items.filter(v => matches(v, t.id, eod)).length;
    return out;
  }, [items]);

  const rows = useMemo(() => {
    const eod = endOfDay(Date.now());
    const q = query.trim().toLowerCase();
    const list = items.filter(v =>
      matches(v, tab, eod)
      && (!activeTag || (v.tags ?? []).includes(activeTag))
      && (timeBudget === null || v.timeEstimateMin <= timeBudget)
      && (!q || `${v.title} ${v.snippet} ${v.domain} ${(v.tags ?? []).join(' ')}`.toLowerCase().includes(q)),
    );
    const sign = dir === 'asc' ? 1 : -1;
    const cmp = (a: ItemView, b: ItemView): number => {
      if (sort === 'title') return a.title.localeCompare(b.title) * sign;
      if (sort === 'newest') return (b.createdAt - a.createdAt) * sign;
      if (sort === 'area') return a.domain.localeCompare(b.domain) * sign;
      if (sort === 'energy') return (ENERGY_RANK[a.energy] - ENERGY_RANK[b.energy]) * sign;
      if (sort === 'time') return (a.timeEstimateMin - b.timeEstimateMin) * sign;
      return 0;
    };
    return list.sort((a, b) => {
      const openA = a.status !== 'Completed' ? 0 : 1;
      const openB = b.status !== 'Completed' ? 0 : 1;
      if (openA !== openB) return openA - openB;
      if (sort === 'smart') {
        const r = rank(a, eod) - rank(b, eod);
        if (r !== 0) return r;
        if (rank(a, eod) <= 2) return (a.dueAt ?? 0) - (b.dueAt ?? 0) || a.createdAt - b.createdAt;
        if (a.status === 'Completed') return (b.completedAt ?? 0) - (a.completedAt ?? 0);
        return b.createdAt - a.createdAt;
      }
      const c = cmp(a, b);
      return c !== 0 ? c : b.createdAt - a.createdAt;
    });
  }, [items, tab, query, activeTag, timeBudget, sort, dir]);

  const visible = rows.slice(0, limit);
  const pickSort = (id: SortId) => {
    if (sort === id) setDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSort(id); setDir('asc'); }
  };

  return (
    <div id="list" className="card pop scroll-mt-6 p-4 sm:p-5">
      <div data-tour="list" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={label}>{t.tlYourGoals}</p>
          <h3 className="mt-1 text-[17px] leading-tight">
            {t.tlEverything} <span className="mono text-sm font-bold text-[var(--ink3)]">{rows.length}</span>
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {inboxCount > 0 && (
            <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={onTriage}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--yellow)] px-3.5 h-10 text-xs font-semibold text-[#3A2A20] cursor-pointer">
              <Inbox className="w-4 h-4" /> {t.triage} · {inboxCount}
            </motion.button>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--ink3)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input id="task-search" value={query} onChange={e => onQuery(e.target.value)} placeholder={t.tlSearch}
              className="w-full rounded-full bg-[var(--surface2)] border-2 border-transparent focus:border-[var(--accent)]/50 focus:bg-[var(--surface)] pl-10 pr-9 h-10 text-sm font-medium outline-none transition-all placeholder:text-[var(--ink3)] placeholder:font-bold" />
            {query && (
              <button type="button" onClick={() => onQuery('')} aria-label={t.arClearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex gap-1 overflow-x-auto no-scrollbar border-b border-[var(--line)]">
        {TABS.map(t2 => (
          <button key={t2.id} type="button" onClick={() => onTab(t2.id)}
            className={`relative px-3.5 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${tab === t2.id ? 'text-[var(--ink)]' : 'text-[var(--ink3)] hover:text-[var(--ink2)]'}`}>
            {t[t2.key as keyof typeof t] as string}
            {(t2.id === 'inbox' || t2.id === 'nudge' || t2.id === 'today' || t2.id === 'repeating' || t2.id === 'three') && (tabCounts[t2.id] ?? 0) > 0 && (
              <span className="mono ml-1.5 rounded-full bg-[var(--surface2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink2)]">{tabCounts[t2.id]}</span>
            )}
            {tab === t2.id && (
              <motion.span layoutId="task-tab-underline" transition={{ type: 'spring', duration: 0.28, bounce: 0 }} className="absolute left-3 right-3 -bottom-px h-[2px] bg-[var(--accent)]" />
            )}
          </button>
        ))}
      </div>

      <TimeBudget value={timeBudget} onChange={onTimeBudget} />

      {/* Sort & Tags bar */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className={label}>{t.sort}</span>
        {SORTS.map(s => {
          const on = sort === s.id;
          return (
            <button key={s.id} type="button" onClick={() => pickSort(s.id)} aria-pressed={on}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer transition-all ${on ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--surface2)] text-[var(--ink2)] hover:text-[var(--ink)]'}`}>
              {t[s.key as keyof typeof t] as string}
              {on ? (dir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-50" />}
            </button>
          );
        })}
      </div>

      {allTags.length > 0 && (
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className={`${label} inline-flex items-center gap-1 shrink-0`}><Tag className="w-3 h-3" /> {t.tags}</span>
          {activeTag && (
            <button type="button" onClick={() => onTag(null)} className="shrink-0 rounded-full bg-[var(--ink)] text-[var(--bg)] px-2.5 py-1 text-xs font-semibold cursor-pointer">
              #{activeTag} ✕
            </button>
          )}
          {allTags.filter(([t]) => t !== activeTag).map(([t, c]) => (
            <button key={t} type="button" onClick={() => onTag(t)}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer transition-colors">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: tagColor(t) }} />#{t} <span className="opacity-60">{c}</span>
            </button>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-4 rounded-[14px] bg-[var(--surface2)] py-14 px-6 text-center">
          <p className="text-base font-semibold">{tab === 'inbox' ? t.tlInboxZero : t.tlNothingHere}</p>
          <p className="mt-1 text-sm font-bold text-[var(--ink2)]">{t.tlEmptyHint}</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          <AnimatePresence initial={false}>
            {visible.map(item => {
              const done = item.status === 'Completed';
              const open = openId === item.id;
              const shrinking = shrinkId === item.id;
              const doneSteps = item.steps.filter(s => s.done).length;
              const toggle = () => setOpenId(open ? null : item.id);
              const d = draft[item.id] ?? '';
              const td = tagDraft[item.id] ?? '';
              const hasReminder = !done && item.reminderAt !== null && item.reminderAt !== undefined && item.reminderAt > Date.now();
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: done ? 0.62 : 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -6 }}
                  transition={{ duration: 0.22 }}
                  data-testid="task-row"
                  className={`rounded-[14px] border bg-[var(--surface)] p-3.5 sm:p-4 transition-colors duration-200 ${open || shrinking ? 'border-[var(--accent)]/60' : 'border-[var(--line)] hover:border-[var(--ink3)]/60'}`}
                >
                  <div className="grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-3">
                    <IconCircle domain={item.domain} isDark={isDark} />
                    <div className="min-w-0">
                      <button type="button" onClick={toggle} className="block w-full text-left cursor-pointer">
                        <span className={`text-[15px] font-medium leading-snug ${done ? 'line-through text-[var(--ink2)]' : 'text-[var(--ink)]'}`}>{item.title}</span>
                      </button>
                      {item.snippet && <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)] line-clamp-2">{item.snippet}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs font-medium">
                        <span className="inline-flex items-center gap-1.5 text-[var(--ink2)]"><EnergyDots energy={item.energy} />{energyLabel(t, item.energy)}</span>
                        <span className="mono rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[var(--ink2)]">{item.timeEstimateMin}m</span>
                        <span style={{ color: domainColor(item.domain, isDark) }}>{domainLabel(t, item.domain)}</span>
                        {item.dueLabel && (
                          <span className={`rounded-full px-2 py-0.5 ${item.late ? 'bg-[var(--red-soft)] text-[var(--red)]' : item.plan === 'today' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--blue-soft)] text-[var(--blue)]'}`}>
                            {translateDue(t, item.dueLabel)}
                          </span>
                        )}
                        {item.repeat && item.repeat !== 'none' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--blue-soft)] px-2 py-0.5 text-[var(--blue)]">
                            <Repeat className="w-3 h-3" /> {translateRepeat(t, item.repeat)}
                          </span>
                        )}
                        {typeof item.scheduledHour === 'number' && !done && (
                          <span className="mono inline-flex items-center gap-1 rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[var(--ink2)]">
                            <Clock className="w-3 h-3" /> {fmtHour(item.scheduledHour)}
                          </span>
                        )}
                        {hasReminder && (
                          <span className="mono inline-flex items-center gap-1 rounded-full bg-[var(--yellow-soft)] px-2 py-0.5 text-[#8A5E00] dark:text-[#FFD166]">
                            <BellRing className="w-3 h-3" /> {new Date(item.reminderAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                          </span>
                        )}
                        {(item.tags ?? []).map(t => (
                          <button key={t} type="button" onClick={() => onTag(activeTag === t ? null : t)}
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-80"
                            style={{ background: `${tagColor(t)}1f`, color: tagColor(t) }}>
                            #{t}
                          </button>
                        ))}
                        {item.stale && !done && <span className="rounded-full bg-[var(--yellow-soft)] px-2 py-0.5 text-[#8A5E00] dark:text-[#FFD166]">{t.tabNudge}</span>}
                        {done && <span className="text-[var(--green)]">{t.done}</span>}
                        {item.status === 'Filed' && <span className="text-[var(--ink3)]">{t.tlKeptAsNote}</span>}
                        {doneSteps > 0 && <span className="mono text-[var(--ink3)]">{t.stepsOf(doneSteps, item.steps.length)}</span>}
                        <button type="button" onClick={toggle} className="ml-auto inline-flex items-center gap-1 text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">
                          {open ? t.tlHide : item.steps.length ? t.tlEditSteps : t.tlBreakDown} <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 sm:ml-2">
                      {item.type === 'todo' && !done && (
                        <>
                          <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => onStar(item.id)} aria-pressed={!!item.starred}
                            title={item.starred ? "Remove from today's three" : "Add to today's three"}
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors ${item.starred ? 'text-[var(--yellow)]' : 'text-[var(--ink3)] hover:text-[var(--ink)]'}`}>
                            <Star className="h-5 w-5" fill={item.starred ? 'currentColor' : 'none'} />
                          </motion.button>
                          {(item.stale || item.late) && (
                            <button type="button" onClick={() => onStuck(item)} title={t.arWhyStuck} aria-label={t.arWhyStuck}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--ink3)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors">
                              <LifeBuoy className="h-[18px] w-[18px]" />
                            </button>
                          )}
                          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => setShrinkId(shrinking ? null : item.id)}
                            title={t.tipShrinkStarter}
                            className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-colors ${shrinking ? 'bg-[#A855F7] text-white' : 'bg-[#A855F7]/15 text-[#A855F7] hover:bg-[#A855F7] hover:text-white'}`}>
                            <Wand2 className="w-4 h-4" />
                          </motion.button>
                          <button type="button" onClick={() => openGcal(item.dueAt !== null ? gcalAllDayUrl(item.title, item.dueAt) : gcalTimedUrl(item.title, Date.now() + 3_600_000, item.timeEstimateMin))}
                            title={t.gcalAdd} aria-label={t.gcalAdd}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--ink3)] hover:bg-[var(--yellow)]/15 hover:text-[var(--yellow)] cursor-pointer transition-colors">
                            <CalendarPlus className="h-[18px] w-[18px]" />
                          </button>
                          <motion.button type="button" whileTap={{ scale: 0.92 }} data-testid="focus" onClick={() => onFocus(item)} title={t.tipFocusOne}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-white px-3.5 h-10 text-[13px] font-semibold cursor-pointer">
                            <Play className="w-3.5 h-3.5 fill-current" /> {t.focus}
                          </motion.button>
                        </>
                      )}
                      {item.type === 'todo' ? (
                        <motion.button type="button" whileTap={{ scale: 0.85 }} data-testid="complete" onClick={() => onToggleComplete(item.id)} aria-label={done ? 'Reopen' : 'Done'} title={done ? 'Reopen' : 'Done'}
                          className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-all cursor-pointer ${done ? 'check-pop bg-[var(--green)] text-white' : 'bg-[var(--green-soft)] text-[var(--green)] border-2 border-[var(--green)]/30 '}`}>
                          <Check className="w-5 h-5" strokeWidth={3.5} />
                        </motion.button>
                      ) : item.status === 'Brain Dump' ? (
                        <button type="button" onClick={() => onConvert(item.id)} title={t.tipConvert}
                          className="h-10 shrink-0 rounded-full bg-[var(--yellow)] px-3.5 text-xs font-semibold text-[#3A2A20] cursor-pointer active:scale-95">
                          {t.makeGoal}
                        </button>
                      ) : null}
                      <button type="button" onClick={() => onDelete(item.id)} aria-label={t.arDelete} title="Delete (you can undo)"
                        className="w-10 h-10 shrink-0 rounded-full bg-[var(--surface2)] text-[var(--ink3)] hover:bg-[var(--red-soft)] hover:text-[var(--red)] flex items-center justify-center cursor-pointer transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Shrink It! drawer */}
                  <AnimatePresence>
                    {shrinking && !done && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3.5 rounded-[14px] bg-[#A855F7]/10 border border-[#A855F7]/25 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A855F7] flex items-center gap-1.5">
                              <Wand2 className="w-3.5 h-3.5" /> {t.tlShrinkIt}
                            </p>
                            <button type="button" onClick={() => setShrinkId(null)} className="text-xs font-medium text-[var(--ink3)] hover:text-[var(--ink)] cursor-pointer">{t.close}</button>
                          </div>
                          <p className="mt-1 text-xs font-bold text-[var(--ink2)]">{t.tlShrinkHint}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {suggestMicroStarters(item.title, item.domain).map((starter, idx) => (
                              <ShrinkStarter key={idx} starter={starter} onPick={() => { onShrink(item.id, starter); setShrinkId(null); setOpenId(item.id); }} />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Expanded editor */}
                  <AnimatePresence>
                    {open && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 rounded-[14px] bg-[var(--surface2)] p-4 grid gap-4">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <label className="block min-w-0">
                              <span className={label}>{item.type === 'todo' ? t.tlGoalName : t.tlNoteName}</span>
                              <input key={`${item.id}-t`} defaultValue={item.title} maxLength={160}
                                onBlur={e => { const v = e.target.value.trim(); if (v && v !== item.title) onPatch(item.id, { title: v }); }}
                                onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                                className={inline} />
                            </label>
                            <label className="block min-w-0">
                              <span className={label}>{t.tlDetails}</span>
                              <input key={`${item.id}-s`} defaultValue={item.snippet} maxLength={600} placeholder={t.tlDetailsPh}
                                onBlur={e => { const v = e.target.value.trim(); if (v !== item.snippet) onPatch(item.id, { snippet: v }); }}
                                className={inline} />
                            </label>
                          </div>

                          {/* Small steps */}
                          <div>
                            <span className={label}>{t.tlSmallSteps}</span>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {item.steps.map(s => (
                                <span key={s.id} className={`inline-flex items-center gap-1.5 rounded-full border bg-[var(--surface)] py-1 pl-1 pr-2.5 text-xs font-medium ${s.done ? 'border-transparent bg-[var(--green-soft)] text-[var(--green)]' : 'border-[var(--line)]'}`}>
                                  <button type="button" onClick={() => onPatch(item.id, { steps: item.steps.map(x => (x.id === s.id ? { ...x, done: !x.done } : x)) })} aria-label={s.done ? 'Undo step' : 'Step done'}
                                    className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-all ${s.done ? 'bg-[var(--green)] text-white' : 'border-2 border-[var(--surface3)] hover:border-[var(--accent)]'}`}>
                                    {s.done && <Check className="w-3 h-3" strokeWidth={3.5} />}
                                  </button>
                                  <span className={s.done ? 'line-through' : ''}>{s.text}</span>
                                  <button type="button" onClick={() => onPatch(item.id, { steps: item.steps.filter(x => x.id !== s.id) })} aria-label={t.arRemoveStep} className="ml-0.5 text-[var(--ink3)] hover:text-[var(--red)] cursor-pointer">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ))}
                              {item.steps.length === 0 && <span className="text-xs font-bold text-[var(--ink3)]">{t.tlNoSteps}</span>}
                            </div>
                            <form className="mt-3 flex items-center gap-2 rounded-full bg-[var(--surface)] p-1.5 pl-4"
                              onSubmit={e => {
                                e.preventDefault();
                                const t = d.trim();
                                if (!t) return;
                                onPatch(item.id, { steps: [...item.steps, { id: uid(), text: t, done: false }] });
                                setDraft(dr => ({ ...dr, [item.id]: '' }));
                              }}>
                              <input value={d} onChange={e => setDraft(dr => ({ ...dr, [item.id]: e.target.value }))} placeholder={t.tlAddStepPh} maxLength={160}
                                className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none placeholder:text-[var(--ink3)]" />
                              <button type="submit" disabled={!d.trim()} className="shrink-0 rounded-full bg-[var(--ink)] text-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                                {t.tlAddStep}
                              </button>
                            </form>
                          </div>

                          {/* Tags */}
                          <div>
                            <span className={label}>{t.tags}</span>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {(item.tags ?? []).map(t => (
                                <span key={t} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: `${tagColor(t)}20`, color: tagColor(t) }}>
                                  #{t}
                                  <button type="button" onClick={() => onPatch(item.id, { tags: (item.tags ?? []).filter(x => x !== t) })} aria-label={`Remove tag ${t}`} className="cursor-pointer opacity-70 hover:opacity-100">
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                              <form className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] pl-3 pr-1 py-1"
                                onSubmit={e => {
                                  e.preventDefault();
                                  const clean = td.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-').slice(0, 20);
                                  if (!clean) return;
                                  const next = [...new Set([...(item.tags ?? []), clean])].slice(0, 6);
                                  onPatch(item.id, { tags: next });
                                  setTagDraft(p => ({ ...p, [item.id]: '' }));
                                }}>
                                <input value={td} onChange={e => setTagDraft(p => ({ ...p, [item.id]: e.target.value }))} placeholder="+ add tag"
                                  className="w-24 bg-transparent text-xs font-bold outline-none placeholder:text-[var(--ink3)]" />
                                <button type="submit" disabled={!td.trim()} className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-40">{t.add}</button>
                              </form>
                            </div>
                          </div>

                          {/* Plan, Repeat, Time-block & Reminder */}
                          {item.type === 'todo' && !done && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={label}>When</span>
                                {PLANS.map(p => (
                                  <button key={p.id} type="button" onClick={() => onPlan(item.id, p.id)} aria-pressed={item.plan === p.id}
                                    className={`rounded-full border-2 px-3 py-1 text-xs font-medium cursor-pointer transition-all ${item.plan === p.id ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink2)] hover:border-[var(--ink3)]'}`}>
                                    {t[p.key as keyof typeof t] as string}
                                  </button>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={label}>{t.tlRepeat}</span>
                                {REPEATS.map(r => {
                                  const curRep: RepeatFreq = item.repeat ?? 'none';
                                  return (
                                    <button key={r} type="button" onClick={() => onPatch(item.id, { repeat: r === 'none' ? undefined : r })}
                                      className={`rounded-full border-2 px-2.5 py-1 text-xs font-medium cursor-pointer transition-all ${curRep === r ? 'border-[var(--blue)] bg-[var(--blue-soft)] text-[var(--ink)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink2)]'}`}>
                                      {r === 'none' ? t.tlNoRepeat : translateRepeat(t, r)}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span className={label}>{t.tlTimeSlot}</span>
                                <select
                                  aria-label={t.arScheduleHour}
                                  value={typeof item.scheduledHour === 'number' ? String(item.scheduledHour) : ''}
                                  onChange={e => onPatch(item.id, { scheduledHour: e.target.value === '' ? null : Number(e.target.value) })}
                                  className="rounded-full bg-[var(--surface)] border border-[var(--line)] px-3 py-1 text-xs font-medium outline-none cursor-pointer"
                                >
                                  <option value="">{t.tlUnscheduled}</option>
                                  {SCHEDULE_HOURS.map(h => <option key={h} value={h}>{fmtHour(h)}</option>)}
                                </select>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={label}>{t.tlRemind}</span>
                                {[15, 60].map(m => (
                                  <button key={m} type="button" onClick={() => onRemind(item.id, m)}
                                    className="rounded-full bg-[var(--surface)] border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink2)] hover:border-[var(--accent)] cursor-pointer">
                                    {t.tlIn(m === 60 ? '1h' : `${m}m`)}
                                  </button>
                                ))}
                                {hasReminder && (
                                  <button type="button" onClick={() => onRemind(item.id, null)}
                                    className="rounded-full bg-[var(--red-soft)] text-[var(--red)] px-2.5 py-1 text-xs font-semibold cursor-pointer">
                                    {t.clear}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          <p className="mono text-[11px] font-bold text-[var(--ink3)]">
                            {t.captured} {translateAge(t, item.createdAtLabel)}{item.focusMinutesLogged > 0 ? ` · ${t.tlFocusedSoFar(item.focusMinutesLogged)}` : ''}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {rows.length > visible.length && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setLimit(l => l + 10)} className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-2.5 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)]">
            {t.tlShowMore(Math.min(10, rows.length - visible.length), rows.length - visible.length)}
          </button>
        </div>
      )}
    </div>
  );
}
