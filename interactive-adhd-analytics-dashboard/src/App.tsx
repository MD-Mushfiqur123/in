import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Award, BarChart3, Calendar, Check, Gift, HeartPulse, LayoutGrid, Lock, Mic, Music, Play, Plus, Printer, Repeat, Sunrise, Timer as TimerIcon, TreePine,
  BookOpen, Command, CornerDownLeft, Moon, RotateCcw, Settings, Sparkles, Sun, Target, X, Zap, type LucideIcon,
} from 'lucide-react';
import heroImg from './assets/images/hero-plane.jpg';
import jetImg from './assets/images/pip-jet.webp';
import rocketImg from './assets/images/pip-rocket.webp';
import metimeImg from './assets/images/metime.jpg';
import wavingImg from './assets/images/pip-waving.webp';
import focusImg from './assets/images/pip-focus.webp';
import calmImg from './assets/images/pip-wellbeing.webp';
import sleepImg from './assets/images/pip-quiet.webp';
import captureImg from './assets/images/pip-capture.webp';
import { parseCapture } from './lib/parseCapture';
import { encryptBackupText, decryptBackupText, isEncryptedBackup } from './lib/cryptobackup';
import { downloadIcs, upcomingGoals } from './lib/ics';
import { Intro } from './components/Intro';
import { CoachModal, WelcomeBack, WindDownModal } from './components/Features';
import {
  ActivityEvent, ANCHOR_COLORS, Anchor, DATE_RANGE_LABELS, DAY, DOMAINS, DEFAULT_SETTINGS, ENERGIES,
  DateRange, DomainSegment, EnergyLevel, HealthLog, HealthValues, ItemType, ItemView, Plan, REPEATS, REPEAT_LABEL, RepeatFreq,
  HEALTH_DEFAULTS, HEALTH_LIMITS, SanctuaryItem, Settings as AppSettings, WeeklyReview, deriveItem, endOfDay, extractTags,
  healthValues, nextRepeatDue, planToDue, sameHealthValues, startOfDay, suggestMicroStarters,
} from './data/adhdData';
import { FlowDB, uid, cleanSettings, type GameRow, type Snapshot } from './db/db';
import {
  anchorStats, bestStreak, buildHeatmap, buildHourly, buildInsights, buildKpis, buildProgress,
  buildSeries, doneByDay, fmtHour, habitStats, isRestToday, makeBuckets, moodToday, moodWeek, resolveRange,
  restByDay, restDays, startOfWeek, streakFromDays, winDays, freezeTokens,
  buildCalendar, healthSeries, sleepFinding, waterFinding,
} from './lib/analytics';
import { CHALLENGES, QUEST_CHAINS, SHOP_ITEMS, passKey, weekEventsOf, weekKey, type ChallengeDef, type QuestChain, type ShopItem } from './lib/game';
import { paddingFactor, planDay } from './lib/planner';
import { relax, MOOD_LIST, MOOD_CATEGORIES, type MoodId, type MoodCategory } from './lib/music';
import { makeExample } from './lib/example';
import { playBell, playPop, playWin } from './lib/sound';
import { ActivityHeatmap, DomainDonut, HourBars, MomentumChart } from './components/Charts';
import { TaskList, type TaskTab } from './components/TaskList';
import { FocusModal } from './components/FocusModal';
import { DayTimeline } from './components/DayTimeline';
import { CalendarPanel } from './components/CalendarHealth';
import { HealthPanel } from './components/HealthPanel';
import { SmartPlanner } from './components/SmartPlanner';
import { SkyBackdrop } from './components/Backdrop';
import { Tour, GuidePage } from './components/PipTour';
import {
  BoosterBar, BodyDoubleModal, DumpSprintModal, ShuffleModal, DopamineMenuModal, TransitionModal, FreezeModal,
  LevelUpOverlay, PipFlyby, type BoosterId,
} from './components/Boosters';
import { Chip, EnergyDots, HeroHeader, WeekStrip, Seg, Select, domainColor, type MoodAction } from './components/Pieces';
import { AnchorsCard, BadgesAndLevelCard, EmptyChart, InsightsCard, MeTimeBreatheCard, MoodPanel, TodayCard } from './components/Panels';
import { Onboarding, SettingsDrawer, TriageModal, type DataStats, type OnboardResult } from './components/Overlays';
import { BreatheModal, CommandPalette, WeeklyReviewModal, ShortcutsModal, MilestoneJournalModal } from './components/ModalsExtra';
import { HabitTracker } from './components/HabitTracker';
import { EvolutionCard, PipShopCard, QuestCard, WeeklyChallengeCard, type EvolutionTier } from './components/Gamification';
import { TimeLens } from './components/TimeLens';
import { ForestTab } from './components/ForestTab';
import { Sheet } from './components/Sheet';
import { QuoteCard } from './components/QuoteCard';
import { RecentSessions } from './components/RecentSessions';
import { GrovePassCard, MysteryEggCard, MatrixCard, DistractionCard, YearWrappedCard } from './components/GroveExtras';
import { ShareCards } from './components/ShareCards';
import { treeStats, TREE_MINUTES, crossedMilestones, crossedGroveTiers } from './lib/grove';
import { energyCurve, peakWindow, weekdayWins, habitCorrelations, focusStreak, switchCount, bodyDoubleEffect } from './lib/insights';
import { ROUTINES, type Routine } from './lib/routines';
import { strings } from './lib/i18n';
import { PipAI } from './components/PipAI';
import { WeeklyReport, buildReportData } from './components/WeeklyReport';
import type { AiContext, PlanEntry } from './lib/ai';
import { AnimatedNumber, FloatingRewards, MOMENTUM, SPRING, EXIT, useVoiceCapture, type RewardPop } from './components/Motion';

const RANGES: DateRange[] = ['today', '7d', '30d', '90d'];
type ViewMode = 'all' | 'today' | 'focus' | 'forest' | 'schedule' | 'calendar' | 'health' | 'analytics' | 'pip' | 'guide';
const VIEWS: Array<{ id: ViewMode; label: string; icon: LucideIcon }> = [
  { id: 'all', label: 'Dashboard', icon: LayoutGrid },
  { id: 'today', label: 'Today', icon: Target },
  { id: 'focus', label: 'Focus', icon: TimerIcon },
  { id: 'forest', label: 'Forest', icon: TreePine },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'pip', label: 'Pip & Badges', icon: Award },
  { id: 'guide', label: 'Guide', icon: BookOpen },
];
const ghostBtn = 'inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer transition-all hover:border-[var(--ink3)]';

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function KpiCard({ label, hint, value, decimals = 0, suffix = '', trend, onClick }: {
  label: string; hint: string; value: number; decimals?: number; suffix?: string;
  trend: { up: boolean; label: string; has: boolean }; onClick: () => void;
}) {
  const empty = value === 0;
  return (
    <button type="button" onClick={onClick} className="card card-interactive p-4 text-left cursor-pointer">
      <p className="text-[13px] font-medium text-[var(--ink2)]">{label}</p>
      <p className={`display mono mt-1.5 text-[28px] leading-none ${empty ? 'text-[var(--ink3)]' : 'text-[var(--ink)]'}`}>
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
      </p>
      <p className="mt-1.5 text-[12px] leading-snug text-[var(--ink2)]">{hint}</p>
      {trend.has && <p className={`mt-2.5 border-t border-[var(--line)] pt-2.5 text-[12px] font-medium ${trend.up ? 'text-[var(--green)]' : 'text-[var(--ink2)]'}`}>{trend.label}</p>}
    </button>
  );
}

type NewItem = {
  title: string; type: ItemType; domain: DomainSegment; energy: EnergyLevel;
  timeEstimateMin: number; plan: Plan; repeat?: RepeatFreq; tags?: string[];
};

export function App() {
  const db = useMemo(() => new FlowDB(), []);
  const [ready, setReady] = useState(false);
  const [raw, setRaw] = useState<SanctuaryItem[]>([]);
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [anchors, setAnchors] = useState<Anchor[]>([]);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [health, setHealth] = useState<HealthLog[]>([]);
  const [game, setGame] = useState<GameRow[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [calSelected, setCalSelected] = useState<number | null>(() => startOfDay(Date.now()));
  const [healthEdit, setHealthEdit] = useState<{ day: number; values: HealthValues } | null>(null);
  const [moodMusic, setMoodMusic] = useState<string>('off');
  const [musicOpen, setMusicOpen] = useState(false);
  const [booster, setBooster] = useState<BoosterId | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const skipLevelJump = useRef(false);
  const lastLevel = useRef<number | null>(null);
  const [flyby, setFlyby] = useState(0);
  const [transitionFrom, setTransitionFrom] = useState<ItemView | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [introPlaying, setIntroPlaying] = useState(true);
  const [timeBudget, setTimeBudget] = useState<number | null>(null);
  const [coachFor, setCoachFor] = useState<ItemView | null>(null);
  const [windDownOpen, setWindDownOpen] = useState(false);
  const openWindDown = () => setWindDownOpen(true);
  const returnToGuide = useRef(false);
  const lastCompletedId = useRef<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [systemDark, setSystemDark] = useState(false);
  const [backend, setBackend] = useState<DataStats['backend']>('memory');
  const [dbError, setDbError] = useState<string | null>(null);

  const [view, setView] = useState<ViewMode>('all');
  const viewNav = useRef<HTMLElement>(null);
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [domainFilter, setDomainFilter] = useState<DomainSegment | 'All'>('All');
  const [energyFilter, setEnergyFilter] = useState<EnergyLevel | 'All'>('All');
  const [hourFilter, setHourFilter] = useState<number | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [tab, setTab] = useState<TaskTab>('all');
  const [query, setQuery] = useState('');

  const [focusOpen, setFocusOpen] = useState(false);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [triageOpen, setTriageOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pwSheet, setPwSheet] = useState<null | 'export' | 'import'>(null);
  const [pwValue, setPwValue] = useState('');
  const [pendingEnc, setPendingEnc] = useState<string | null>(null);
  const [installEvt, setInstallEvt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [swWaiting, setSwWaiting] = useState(false);
  const [pwaDismissed, setPwaDismissed] = useState(false);
  const [backupLog, setBackupLog] = useState<Array<{ at: number; kind: string; enc: boolean }>>([]);
  const [breatheOpen, setBreatheOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [rewards, setRewards] = useState<RewardPop[]>([]);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [journalAsk, setJournalAsk] = useState<number | null>(null);
  const [focusPreset, setFocusPreset] = useState<number | null>(null);
  const [rewardDraft, setRewardDraft] = useState('');
  const finishIntro = useCallback(() => setIntroPlaying(false), []);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [capTitle, setCapTitle] = useState('');
  const [capType, setCapType] = useState<ItemType>('todo');
  const [capPlan, setCapPlan] = useState<Plan>('today');
  const [capDomain, setCapDomain] = useState<DomainSegment>('Quick Capture');
  const [capEnergy, setCapEnergy] = useState<EnergyLevel>('Medium Flow');
  const [capTime, setCapTime] = useState(15);
  const [capRepeat, setCapRepeat] = useState<RepeatFreq>('none');

  const voice = useVoiceCapture(t => setCapTitle(t), msg => showToast(msg));

  useLayoutEffect(() => {
    const nav = viewNav.current;
    if (!nav) return;
    const keepSectionVisible = () => {
      const current = nav.querySelector('[aria-current="page"]');
      if (current) {
        const bounds = nav.getBoundingClientRect();
        const selected = current.getBoundingClientRect();
        if (selected.left < bounds.left || selected.right > bounds.right) {
          nav.scrollLeft += selected.left + selected.width / 2 - (bounds.left + bounds.width / 2);
        }
      }
      // Tell the CSS which edges actually overflow so the fades only appear where they mean something.
      const sliver = 2;
      nav.dataset.overflowLeft = String(nav.scrollLeft > sliver);
      nav.dataset.overflowRight = String(nav.scrollLeft + nav.clientWidth < nav.scrollWidth - sliver);
    };
    keepSectionVisible();
    const observer = new ResizeObserver(keepSectionVisible);
    observer.observe(nav);
    nav.addEventListener('scroll', keepSectionVisible, { passive: true });
    window.addEventListener('resize', keepSectionVisible);
    return () => { observer.disconnect(); nav.removeEventListener('scroll', keepSectionVisible); window.removeEventListener('resize', keepSectionVisible); };
  }, [view, ready, settings.onboarded]);

  /* ---------- load, tick, flush ---------- */
  useEffect(() => {
    let alive = true;
    const apply = (s: Snapshot) => {
      if (!alive) return;
      setRaw(s.items); setEvents(s.events); setAnchors(s.anchors); setReviews(s.reviews); setHealth(s.health); setGame(s.game); setSettings(s.settings);
      setBackend(db.backend); setDbError(db.lastError); setNow(Date.now()); setReady(true);
    };
    db.load().then(apply).catch(() => apply(db.snapshot));
    return () => { alive = false; };
  }, [db]);

  useEffect(() => {
    const t = setInterval(() => { setNow(Date.now()); setBackend(db.backend); setDbError(db.lastError); }, 15000);
    return () => clearInterval(t);
  }, [db]);

  useEffect(() => () => { relax.stop(); }, []);

  useEffect(() => {
    const h = () => { if (document.visibilityState === 'hidden') db.flush(); };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', h);
    return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('pagehide', h); };
  }, [db]);

  /* ---------- timed reminders checker ---------- */
  const rawRef = useRef(raw);
  rawRef.current = raw;
  const soundRef = useRef(settings.sound);
  soundRef.current = settings.sound;

  useEffect(() => {
    const due = rawRef.current.filter(i => i.status !== 'Completed' && typeof i.reminderAt === 'number' && i.reminderAt <= now);
    if (due.length === 0) return;
    for (const item of due) {
      const updated: SanctuaryItem = { ...item, reminderAt: null, updatedAt: now };
      setRaw(prev => prev.map(x => (x.id === item.id ? updated : x)));
      void db.put('items', updated);
      if (soundRef.current) playBell();
      showToast(`Reminder: ${item.title}`);
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('flow. reminder', { body: item.title });
        }
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  /* ---------- daily anchor reminders ---------- */
  const anchorsRef = useRef(anchors); anchorsRef.current = anchors;
  const anchorDoneRef = useRef<Set<string>>(new Set());
  const nudgedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const d = new Date(now);
    const nowMin = d.getHours() * 60 + d.getMinutes();
    const dayKey = startOfDay(now);
    for (const a of anchorsRef.current) {
      if (!a.remindAt || anchorDoneRef.current.has(a.id)) continue;
      const [h, m] = a.remindAt.split(':').map(Number);
      const key = `${a.id}:${dayKey}`;
      if (nowMin < h * 60 + m || nudgedRef.current.has(key)) continue;
      nudgedRef.current.add(key);
      if (settings.sound) playBell();
      showToast(`Anchor: ${a.title}`);
      try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('flow. anchor', { body: a.title }); } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  /* ---------- theme ---------- */
  useEffect(() => {
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const apply = () => setSystemDark(!!mq && mq.matches);
    apply();
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, []);
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
  }, [isDark, settings.reduceMotion]);

  /* ---------- derived views (100% from saved data) ---------- */
  const items = useMemo(() => raw.map(i => deriveItem(i, now)), [raw, now]);
  const todayStart = startOfDay(now);
  const range = useMemo(() => resolveRange(dateRange, selectedDay, now), [dateRange, selectedDay, now]);
  const segEvents = useMemo(() => events.filter(e => e.at >= range.from && e.at <= range.to
    && (domainFilter === 'All' || e.domain === domainFilter) && (energyFilter === 'All' || e.energy === energyFilter)), [events, range, domainFilter, energyFilter]);
  const hourEvents = useMemo(() => (hourFilter === null ? segEvents : segEvents.filter(e => new Date(e.at).getHours() === hourFilter)), [segEvents, hourFilter]);
  const buckets = useMemo(() => makeBuckets(range), [range]);
  const series = useMemo(() => buildSeries(buckets, hourEvents), [buckets, hourEvents]);
  const hourly = useMemo(() => buildHourly(segEvents), [segEvents]);
  const heatmapGrid = useMemo(() => buildHeatmap(events, now, 12), [events, now]);

  const listItems = useMemo(() => {
    let list = items.filter(v => (domainFilter === 'All' || v.domain === domainFilter) && (energyFilter === 'All' || v.energy === energyFilter)
      && (hourFilter === null || v.hourOfDay === hourFilter));
    if (selectedDay !== null) {
      list = list.filter(v => (v.createdAt >= range.from && v.createdAt <= range.to)
        || (v.completedAt !== null && v.completedAt >= range.from && v.completedAt <= range.to)
        || (v.status !== 'Completed' && v.dueAt !== null && v.dueAt >= range.from && v.dueAt <= range.to));
    } else {
      list = list.filter(v => v.status !== 'Completed' || (v.completedAt !== null && v.completedAt >= range.from));
    }
    return list;
  }, [items, domainFilter, energyFilter, hourFilter, selectedDay, range]);

  const kpis = useMemo(() => buildKpis(hourEvents, range, listItems), [hourEvents, range, listItems]);
  const insights = useMemo(() => buildInsights(events, items, range), [events, items, range]);
  const progress = useMemo(() => buildProgress(events, items, reviews, now), [events, items, reviews, now]);
  const evolutionTiers: EvolutionTier[] = useMemo(() => [
    { level: 1, name: 'Propeller Mk.I', desc: 'The little red plane that started it all.', image: heroImg },
    { level: 5, name: 'Cloud Jet', desc: 'Faster wings for bigger days.', image: jetImg },
    { level: 10, name: 'Stellar Rocket', desc: 'For when the sky runs out.', image: rocketImg },
  ], []);
  const craft = useMemo(() => [...evolutionTiers].reverse().find(t => progress.level >= t.level) ?? evolutionTiers[0], [evolutionTiers, progress.level]);

  const winDaySet = useMemo(() => winDays(events), [events]);
  const restDaySet = useMemo(() => restDays(events), [events]);
  const restToday = useMemo(() => isRestToday(events, now), [events, now]);
  const winsToday = useMemo(() => events.filter(e => e.type === 'completed' && e.at >= todayStart).length, [events, todayStart]);
  const streak = useMemo(() => streakFromDays(winDaySet, now, restDaySet), [winDaySet, now, restDaySet]);
  const best = useMemo(() => bestStreak(winDaySet, restDaySet), [winDaySet, restDaySet]);
  const weekDone = useMemo(() => doneByDay(events, now), [events, now]);
  const weekRest = useMemo(() => restByDay(events, now), [events, now]);
  const anchorData = useMemo(() => anchorStats(events, now), [events, now]);
  anchorDoneRef.current = anchorData.doneToday;
  const mood = useMemo(() => moodToday(events, now), [events, now]);
  const weekMood = useMemo(() => moodWeek(events, now), [events, now]);
  const totalWins = useMemo(() => events.filter(e => e.type === 'completed').length, [events]);

  const weekStartTs = startOfDay(now - 6 * DAY);
  const winsThisWeek = useMemo(() => events.filter(e => e.type === 'completed' && e.at >= weekStartTs).length, [events, weekStartTs]);
  const focusMinThisWeek = useMemo(() => events.filter(e => e.type === 'focus' && e.at >= weekStartTs).reduce((a, e) => a + (e.value ?? 0), 0), [events, weekStartTs]);

  const openTodos = useMemo(() => items.filter(v => v.type === 'todo' && v.status !== 'Completed'), [items]);
  const eod = endOfDay(now);
  const todayOpen = useMemo(() => openTodos.filter(v => v.dueAt !== null && v.dueAt <= eod)
    .sort((a, b) => Number(b.late) - Number(a.late) || (a.dueAt ?? 0) - (b.dueAt ?? 0) || a.createdAt - b.createdAt), [openTodos, eod]);
  const todaysThree = useMemo(() => openTodos.filter(v => v.starred).slice(0, 3), [openTodos]);
  const lastActivity = useMemo(() => events.reduce((m, e) => Math.max(m, e.at), 0), [events]);
  const awayDays = lastActivity ? Math.floor((now - lastActivity) / 86_400_000) : 0;
  const showWelcomeBack = awayDays >= 3 && settings.welcomeBackDay !== todayStart && view === 'all';
  const sessionsToday = useMemo(() => events.filter(e => e.type === 'focus' && e.at >= todayStart).length, [events, todayStart]);
  const focusByDay = useMemo(() => {
    const out: Array<{ day: number; mins: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const start = startOfDay(now - i * DAY);
      const mins = events
        .filter(e => (e.type === 'focus' || e.type === 'bodydouble') && e.at >= start && e.at < start + DAY)
        .reduce((a, e) => a + (e.value ?? 0), 0);
      out.push({ day: start, mins });
    }
    return out;
  }, [events, now]);
  const focusWeekMin = useMemo(() => focusByDay.reduce((a, d) => a + d.mins, 0), [focusByDay]);
  const groveToday = useMemo(() => treeStats(events, now).todayMinutes, [events, now]);
  const upcoming = useMemo(() => upcomingGoals(items, now).length, [items, now]);
  const introActive = ready && settings.intro && introPlaying;
  const looseEnds = useMemo(() => openTodos.filter(v => v.late || v.stale), [openTodos]);
  const inboxNotes = useMemo(() => items.filter(v => v.type === 'note' && v.status === 'Brain Dump').sort((a, b) => b.createdAt - a.createdAt), [items]);

  const spotlight = spotlightId ? items.find(i => i.id === spotlightId && i.type === 'todo' && i.status !== 'Completed') : undefined;
  const nextUp: ItemView | null = spotlight ?? todayOpen[0] ?? openTodos.find(v => v.plan === 'tomorrow') ?? openTodos[0] ?? null;
  const hasNext = useMemo(() => openTodos.some(v => v.id !== nextUp?.id), [openTodos, nextUp]);
  const hasExample = raw.some(i => i.source === 'example') || anchors.some(a => a.source === 'example');

  /* ---------- health & calendar derivations ---------- */
  const todayLog = useMemo(() => health.find(h => h.day === todayStart) ?? null, [health, todayStart]);
  const savedHealth = useMemo(() => healthValues(todayLog), [todayLog]);
  const healthDraft = healthEdit?.day === todayStart ? healthEdit.values : savedHealth;
  const healthPending = !sameHealthValues(healthDraft, savedHealth);
  const hSeries = useMemo(() => healthSeries(events, health, now, 30), [events, health, now]);
  const calWeeks = useMemo(() => buildCalendar(events, health, items, now, calMonth), [events, health, items, now, calMonth]);
  const sleepNote = useMemo(() => sleepFinding(hSeries, HEALTH_DEFAULTS.sleepGoalHours), [hSeries]);
  const waterNote = useMemo(() => waterFinding(hSeries, HEALTH_DEFAULTS.waterGoal), [hSeries]);

  const tokens = useMemo(() => freezeTokens(events, now), [events, now]);
  const frozenToday = useMemo(() => events.some(e => e.type === 'freeze' && !e.ref && e.at >= todayStart), [events, todayStart]);
  const habitData = useMemo(() => habitStats(events, anchors.filter(a => !a.archived), now), [events, anchors, now]);
  const claimedGame = useMemo(() => new Set(game.map(g => g.id)), [game]);
  const doctor = useMemo(() => {
    const ids = new Set(raw.map(i => i.id));
    const orphans = events.filter(e => e.itemId && !ids.has(e.itemId));
    return { orphans: orphans.length, orphanIds: orphans.map(o => o.id), items: raw.length, events: events.length };
  }, [raw, events]);
  const ownedItems = useMemo(() => new Set(game.filter(g => g.id.startsWith('item:')).map(g => g.id.slice(5))), [game]);
  const equippedItem = useMemo(() => {
    const rows = game.filter(g => g.id.startsWith('equipped:')).sort((a, b) => b.claimedAt - a.claimedAt);
    return rows[0]?.id.slice(9) ?? null;
  }, [game]);
  const weekEvents = useMemo(() => weekEventsOf(events, now), [events, now]);
  const activeWeekLabel = useMemo(() => {
    const s = startOfWeek(now);
    const fmt = (ts: number) => new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${fmt(s)} – ${fmt(s + 6 * DAY)}`;
  }, [now]);
  // Hyperfocus guard: focus/body-double minutes logged in the last 2 hours without a breathe/rest/move event in between.
  const hyperfocusMin = useMemo(() => {
    const twoH = now - 2 * 60 * 60 * 1000;
    const recent = events.filter(e => e.at >= twoH).sort((a, b) => a.at - b.at);
    let acc = 0;
    for (const e of recent) {
      if (e.type === 'focus' || e.type === 'bodydouble') acc += e.value ?? 0;
      else if (e.type === 'breathe' || e.type === 'move' || e.type === 'water' || e.type === 'transition') acc = 0;
    }
    return acc;
  }, [events, now]);

  /* ---------- thirty-feature pack: energy, correlations, streaks, i18n ---------- */
  const t = strings(settings.lang);
  const dayN = useMemo(() => (settings.firstDay ? Math.max(1, Math.floor((todayStart - startOfDay(settings.firstDay)) / DAY) + 1) : null), [settings.firstDay, todayStart]);
  const season = useMemo(() => {
    const m = new Date(now).getMonth();
    if (m === 11 || m <= 1) return { name: 'Winter arc', emoji: '❄️', cls: 'season-winter' };
    if (m <= 4) return { name: 'Spring sprint', emoji: '🌱', cls: 'season-spring' };
    if (m <= 7) return { name: 'Summer stride', emoji: '☀️', cls: 'season-summer' };
    return { name: 'Autumn pace', emoji: '🍂', cls: 'season-autumn' };
  }, [now]);
  const energySlots = useMemo(() => energyCurve(events), [events]);
  const peak = useMemo(() => peakWindow(energySlots), [energySlots]);
  const weekDays = useMemo(() => weekdayWins(events, now), [events, now]);
  const bestDay = useMemo(() => weekDays.reduce((b, d) => (d.avg > b.avg ? d : b), weekDays[0]), [weekDays]);
  const correlations = useMemo(() => habitCorrelations(events, health), [events, health]);
  const focusStreakN = useMemo(() => focusStreak(events, now), [events, now]);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvt(e as unknown as { prompt: () => Promise<void> }); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(r => { if (r?.waiting) setSwWaiting(true); }).catch(() => { /* no sw */ });
    }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  useEffect(() => {
    const map: Record<AppSettings['accent'], [string, string, string]> = {
      sunset: ['#E8601C', '#C94E12', '#FBE7DA'],
      ocean: ['#2F6FE4', '#1F53B8', '#DCE7FB'],
      forest: ['#2E9D6B', '#227A52', '#DFF3E8'],
      violet: ['#8B5CF6', '#7243DB', '#EDE6FD'],
    };
    const [a, d, soft] = map[settings.accent];
    const root = document.documentElement;
    root.style.setProperty('--accent', a);
    root.style.setProperty('--accent-deep', d);
    root.style.setProperty('--accent-soft', isDark ? `color-mix(in srgb, ${a} 16%, transparent)` : soft);
  }, [settings.accent, isDark]);

  useEffect(() => {
    document.documentElement.classList.toggle('readable', settings.readableFont);
  }, [settings.readableFont]);
  const switchesToday = useMemo(() => switchCount(events, now), [events, now]);
  const bodyDouble = useMemo(() => bodyDoubleEffect(events, now), [events, now]);
  const hourNow = new Date(now).getHours();
  const pipMood = useMemo(() => {
    if (hourNow >= 23 || hourNow < 6) return { id: 'asleep', line: 'Pip is asleep. See you tomorrow 🌙' };
    if (streak >= 7) return { id: 'beaming', line: `Pip is beaming — ${streak} days in a row!` };
    if (winsToday >= settings.dailyGoal) return { id: 'proud', line: 'Goal hit. Pip is doing a tiny proud dance.' };
    if (mood !== null && mood <= 2) return { id: 'gentle', line: 'Pip is keeping things gentle today. That is allowed.' };
    return { id: 'cheerful', line: 'Pip is cheerful and ready when you are.' };
  }, [hourNow, streak, winsToday, settings.dailyGoal, mood]);

  const applyRoutine = (r: Routine) => {
    for (const step of r.steps) {
      if (step.kind === 'anchor') addAnchor(step.title);
      else addItem({ title: step.title, type: 'todo', domain: step.domain ?? 'Life Admin', energy: step.energy ?? 'Low Spoon', timeEstimateMin: step.minutes ?? 10, plan: 'today' });
    }
    claimRow(`routine:${r.id}`);
    if (settings.sound) playPop();
    popReward(`+${r.steps.length * 5} XP · ${r.name} added`, '#2E9D6B');
    showToast(`${r.name} ritual added — ${r.steps.length} pieces landed on today.`);
  };
  const addCustomReward = () => {
    const label = rewardDraft.trim();
    if (!label) return;
    const next = [...settings.customRewards, { id: uid(), label: label.slice(0, 40), cost: 200 }];
    updateSettings({ customRewards: next });
    setRewardDraft('');
    if (settings.sound) playPop();
  };
  const redeemCustom = (id: string) => {
    const reward = settings.customRewards.find(r => r.id === id);
    if (!reward) return;
    if (progress.xp < reward.cost) { showToast(`Not yet — ${reward.cost - progress.xp} XP to go.`); return; }
    log({ type: 'shop', ref: `custom:${reward.id}`, value: reward.cost });
    popReward(`${reward.label} 🎉`, '#EC4899');
    celebrate();
    if (settings.sound) playWin();
  };
  const removeCustomReward = (id: string) => updateSettings({ customRewards: settings.customRewards.filter(r => r.id !== id) });
  const printMonth = () => {
    try { window.print(); } catch { showToast('Printing is blocked in this browser.'); }
  };

  /* ---------- smart plan ---------- */
  const completedHours = useMemo(() => events.filter(e => e.type === 'completed').map(e => new Date(e.at).getHours()), [events]);
  const spentMin = useMemo(() => events.filter(e => e.at >= todayStart && (e.type === 'focus' || e.type === 'completed')).reduce((a, e) => a + (e.type === 'focus' ? (e.value ?? 0) : 10), 0), [events, todayStart]);
  const plan = useMemo(() => planDay(openTodos, { completedHours, todayEnergy: todayLog?.energy ?? null, spentMin, allViews: items, restDay: restToday }), [openTodos, completedHours, todayLog, spentMin, items, restToday]);
  const pad = useMemo(() => paddingFactor(items), [items]);
  useEffect(() => {
    if (!ready) return;
    if (lastLevel.current === null) { lastLevel.current = progress.level; return; }
    if (progress.level > lastLevel.current && !skipLevelJump.current) { setLevelUp(progress.level); if (settings.sound) playWin(); }
    skipLevelJump.current = false;
    lastLevel.current = progress.level;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.level, ready]);

  /* ---------- helpers ---------- */
  const popReward = (label: string, color?: string) => {
    const id = uid();
    setRewards(prev => [...prev.slice(-3), { id, label, color }]);
    setTimeout(() => setRewards(prev => prev.filter(r => r.id !== id)), 1500);
  };
  const showToast = (msg: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = setTimeout(() => setToast(null), undo ? 6000 : 3200);
  };
  const celebrate = () => {
    if (settings.reduceMotion) return;
    try { confetti({ particleCount: 52, spread: 72, origin: { y: 0.78 }, colors: ['#FF6B2C', '#3B82F6', '#2BB673', '#FFC531'], disableForReducedMotion: true }); } catch { /* ignore */ }
  };
  const log = (ev: Omit<ActivityEvent, 'id' | 'at'>) => {
    const e: ActivityEvent = { ...ev, id: uid(), at: Date.now() };
    setEvents(prev => [...prev, e]);
    void db.put('events', e);
  };
  const saveItem = (item: SanctuaryItem) => {
    setRaw(prev => (prev.some(i => i.id === item.id) ? prev.map(i => (i.id === item.id ? item : i)) : [item, ...prev]));
    void db.put('items', item);
  };
  const patchItem = (id: string, patch: Partial<SanctuaryItem>) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    saveItem({ ...cur, ...patch, updatedAt: Date.now() });
  };
  const focusCapture = () => {
    if (view !== 'all' && view !== 'today') setView('today');
    setTimeout(() => document.getElementById('capture-input')?.focus(), 50);
  };
  const goList = (t: TaskTab) => {
    if (view === 'schedule' || view === 'pip') setView('all');
    setTab(t); setQuery('');
    setTimeout(() => document.getElementById('list')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 80);
  };

  /* ---------- item actions ---------- */
  const makeItem = (p: NewItem): SanctuaryItem => {
    const ts = Date.now();
    const { title, tags: extracted } = extractTags(p.title);
    const mergedTags = [...new Set([...(p.tags ?? []), ...extracted])].slice(0, 6);
    return {
      id: uid(), title: title.slice(0, 160), snippet: '', type: p.type, domain: p.domain, energy: p.energy,
      timeEstimateMin: p.timeEstimateMin, focusMinutesLogged: 0, status: p.type === 'note' ? 'Brain Dump' : 'Queued',
      createdAt: ts, updatedAt: ts, completedAt: null, dueAt: p.type === 'todo' ? planToDue(p.plan, ts) : null, steps: [],
      repeat: p.type === 'todo' && p.repeat && p.repeat !== 'none' ? p.repeat : undefined,
      tags: mergedTags.length ? mergedTags : undefined,
      scheduledHour: null, reminderAt: null,
    };
  };
  const addItem = (p: NewItem) => {
    const it = makeItem(p);
    saveItem(it);
    log({ type: 'created', itemId: it.id, domain: it.domain, energy: it.energy, itemType: it.type });
    return it;
  };
  const toggleComplete = (id: string) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    if (cur.status === 'Completed') {
      patchItem(id, { status: cur.type === 'note' ? 'Filed' : 'Queued', completedAt: null });
      log({ type: 'reopened', itemId: id });
      return;
    }
    const ts = Date.now();
    patchItem(id, { status: 'Completed', completedAt: ts, reminderAt: null });
    log({ type: 'completed', itemId: id, domain: cur.domain, energy: cur.energy, itemType: cur.type });
    celebrate();
    if (!settings.reduceMotion) setFlyby(f => f + 1);
    if (settings.sound) playWin();
    popReward('+25 XP · Win!', '#2BB673');
    lastCompletedId.current = id;

    // Repeating goal: automatically spawn the next occurrence!
    if (cur.type === 'todo' && cur.repeat && cur.repeat !== 'none') {
      const nextDue = nextRepeatDue(cur.repeat, ts);
      const nextCopy: SanctuaryItem = {
        ...cur,
        id: uid(),
        status: 'Queued',
        createdAt: ts + 1,
        updatedAt: ts + 1,
        completedAt: null,
        focusMinutesLogged: 0,
        dueAt: nextDue,
        reminderAt: null,
        steps: cur.steps.map(s => ({ ...s, id: uid(), done: false })),
      };
      saveItem(nextCopy);
      showToast(`Win logged! Next ${REPEAT_LABEL[cur.repeat].toLowerCase()} copy scheduled.`);
    } else {
      showToast(`Win logged: ${cur.title.length > 44 ? `${cur.title.slice(0, 44)}…` : cur.title}`);
    }
  };
  const shrinkItem = (id: string, starter: string) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    const step = { id: uid(), text: starter, done: false };
    patchItem(id, {
      timeEstimateMin: 5,
      energy: 'Low Spoon',
      steps: [step, ...cur.steps],
    });
    log({ type: 'shrink', itemId: id, domain: cur.domain, energy: 'Low Spoon' });
    if (settings.sound) playPop();
    popReward('+10 XP · Shrunk!', '#A855F7');
    showToast('Shrunk to a 5-min low-spoon starter. Much kinder.');
  };
  const quickShrinkFromToday = (item: ItemView) => {
    const first = suggestMicroStarters(item.title, item.domain)[0];
    shrinkItem(item.id, first);
  };
  const setReminder = (id: string, minutesFromNow: number | null) => {
    if (minutesFromNow === null) {
      patchItem(id, { reminderAt: null });
      showToast('Reminder cleared.');
      return;
    }
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
    } catch { /* ignore */ }
    const target = Date.now() + minutesFromNow * 60000;
    patchItem(id, { reminderAt: target });
    const clock = new Date(target).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    showToast(`Reminder set for ${clock}.`);
  };
  const scheduleHour = (id: string, hour: number | null) => {
    patchItem(id, { scheduledHour: hour });
    if (settings.sound) playPop();
    showToast(hour === null ? 'Moved back to unscheduled.' : `Slotted for ${fmtHour(hour)}.`);
  };
  const convertNote = (id: string, p?: { domain: DomainSegment; energy: EnergyLevel; timeEstimateMin: number; plan: Plan }) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    const plan = p?.plan ?? 'today';
    patchItem(id, { type: 'todo', status: 'Queued', dueAt: planToDue(plan, Date.now()), domain: p?.domain ?? cur.domain, energy: p?.energy ?? cur.energy, timeEstimateMin: p?.timeEstimateMin ?? 10 });
    log({ type: 'converted', itemId: id, domain: p?.domain ?? cur.domain, energy: p?.energy ?? cur.energy, itemType: 'todo' });
    showToast(`Now a goal for ${plan}: ${cur.title.slice(0, 40)}`);
  };
  const fileNote = (id: string) => { patchItem(id, { status: 'Filed' }); log({ type: 'filed', itemId: id }); showToast('Kept as a note.'); };
  const deleteItem = (id: string) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    setRaw(prev => prev.filter(i => i.id !== id));
    void db.remove('items', id);
    showToast(`Let go: ${cur.title.slice(0, 40)}`, () => { saveItem(cur); showToast('Brought back.'); });
  };
  const setPlan = (id: string, plan: Plan) => patchItem(id, { dueAt: planToDue(plan, Date.now()) });
  const toggleStep = (itemId: string, stepId: string) => {
    const cur = raw.find(i => i.id === itemId);
    if (!cur) return;
    const nextSteps = cur.steps.map(s => (s.id === stepId ? { ...s, done: !s.done } : s));
    patchItem(itemId, { steps: nextSteps });
    if (settings.sound) playPop();
  };
  const logSession = (id: string, minutes: number) => {
    const cur = raw.find(i => i.id === id);
    if (!cur || minutes < 1) return;
    const beforeTrees = Math.floor(treeStats(events, Date.now()).minutes / TREE_MINUTES);
    const afterTrees = Math.floor((treeStats(events, Date.now()).minutes + minutes) / TREE_MINUTES);
    patchItem(id, { focusMinutesLogged: cur.focusMinutesLogged + minutes });
    log({ type: 'focus', itemId: id, value: minutes, domain: cur.domain, energy: cur.energy });
    popReward(`+${minutes * 2} XP · ${minutes}m focus`, '#3B82F6');
    showToast(`${minutes} minute${minutes === 1 ? '' : 's'} of focus saved.`);
    if (afterTrees > beforeTrees) {
      const species = crossedMilestones(beforeTrees, afterTrees);
      const tiers = crossedGroveTiers(beforeTrees, afterTrees);
      if (species.length) {
        try {
          confetti({ particleCount: 130, spread: 85, startVelocity: 42, origin: { y: 0.62 }, colors: ['#2E9D6B', '#E8601C', '#EFB73B', '#E58BB4'], disableForReducedMotion: true });
        } catch { /* confetti is decoration */ }
        showToast(`🌱 New species unlocked: ${species[species.length - 1].name}! It will appear in your next trees.`);
      }
      if (tiers.length) showToast(`🏞️ Your grove grew into a ${tiers[tiers.length - 1].name}.`);
    }
  };

  const logDistraction = (itemId: string) => {
    const cur = raw.find(i => i.id === itemId);
    log({ type: 'distraction', itemId, domain: cur?.domain, energy: cur?.energy, itemType: cur?.type });
  };

  /* ---------- anchors, rest day, review, mood, settings ---------- */
  const addAnchor = (title: string) => {
    const a: Anchor = { id: uid(), title, color: ANCHOR_COLORS[anchors.length % ANCHOR_COLORS.length], createdAt: Date.now() };
    setAnchors(p => [...p, a]);
    void db.put('anchors', a);
  };
  const removeAnchor = (id: string) => { setAnchors(p => p.filter(a => a.id !== id)); void db.remove('anchors', id); };
  const toggleAnchor = (id: string) => {
    if (anchorData.doneToday.has(id)) {
      const ev = events.find(e => e.type === 'habit' && e.ref === id && e.at >= todayStart);
      if (!ev) return;
      setEvents(p => p.filter(e => e.id !== ev.id));
      void db.remove('events', ev.id);
      return;
    }
    log({ type: 'habit', ref: id });
    if (settings.sound) playPop();
    popReward('+10 XP · Anchor ✓', '#2BB673');
  };
  const setAnchorTarget = (id: string, targetPerWeek: number) => {
    const a = anchors.find(x => x.id === id);
    if (!a) return;
    const next: Anchor = { ...a, targetPerWeek };
    setAnchors(p => p.map(x => (x.id === id ? next : x)));
    void db.put('anchors', next);
  };
  const freezeAnchor = (id: string) => {
    if (tokens.available < 1) { showToast('No freeze tokens yet. They are earned with 7-day win streaks.'); return; }
    const stat = habitData.byRef[id];
    if (!stat || stat.last30[28]?.frozen) { showToast('Yesterday is already protected by a freeze.'); return; }
    const yesterday = todayStart - DAY;
    if (events.some(e => e.type === 'habit' && e.ref === id && e.at >= yesterday)) { showToast('You checked in yesterday — nothing to freeze.'); return; }
    log({ type: 'freeze', ref: id });
    if (settings.sound) playPop();
    popReward('Yesterday protected', '#5BB8FF');
    showToast('Freeze spent. Your streak survives the missed day.');
  };

  /* ---------- Pip AI & weekly report ---------- */
  const aiContext: AiContext = useMemo(() => ({
    name: settings.name,
    dailyGoal: settings.dailyGoal,
    winsToday,
    streak,
    mood: mood == null ? 'not checked in' : ['', 'Rough', 'Meh', 'Okay', 'Good', 'Great'][mood] ?? 'not checked in',
    energy: todayLog?.energy != null ? `${todayLog.energy}/5` : null,
    openToday: todayOpen.slice(0, 8).map(t => `${t.title} (${t.timeEstimateMin}min)`),
    backlog: openTodos.filter(v => !todayOpen.some(t => t.id === v.id)).slice(0, 5).map(t => t.title),
    anchorsDue: anchors.filter(a => !a.archived && !anchorData.doneToday.has(a.id)).map(a => a.title),
  }), [settings.name, settings.dailyGoal, winsToday, streak, mood, todayLog, todayOpen, openTodos, anchors, anchorData]);
  const applyAiPlan = (entries: PlanEntry[]) => {
    let applied = 0;
    for (const entry of entries) {
      const item = raw.find(i => i.title === entry.title);
      if (!item) continue;
      saveItem({ ...item, scheduledHour: entry.hour, dueAt: endOfDay(now), updatedAt: Date.now() });
      applied += 1;
    }
    setAiOpen(false);
    showToast(applied ? `Plan applied — ${applied} goal${applied === 1 ? '' : 's'} placed on your schedule.` : 'Plan could not be matched to your goals.');
  };
  const addAiSteps = (itemId: string, steps: string[]) => {
    const item = raw.find(i => i.id === itemId);
    if (!item) return;
    const existing = new Set(item.steps.map(s => s.text.toLowerCase()));
    const fresh = steps.filter(s => !existing.has(s.toLowerCase())).map(text => ({ id: uid(), text, done: false }));
    if (!fresh.length) { showToast('Those steps are already on the task.'); return; }
    saveItem({ ...item, steps: [...item.steps, ...fresh], updatedAt: Date.now() });
    setAiOpen(false);
    showToast(`${fresh.length} tiny step${fresh.length === 1 ? '' : 's'} added to the task.`);
  };
  const reportData = useMemo(() => (reportOpen ? buildReportData(events, items, anchors, health, now, progress.badges, streak, best, settings.name) : null), [reportOpen, events, items, anchors, health, now, progress.badges, streak, best, settings.name]);

  /* ---------- gamification: challenges, quests, shop ---------- */
  const claimRow = (id: string) => {
    const row: GameRow = { id, claimedAt: Date.now() };
    setGame(p => (p.some(g => g.id === id) ? p : [...p, row]));
    void db.put('game', row);
  };
  const claimChallenge = (c: ChallengeDef) => {
    const id = `challenge:${weekKey(now)}:${c.id}`;
    if (claimedGame.has(id)) return;
    const current = Math.min(c.target, c.metric(weekEvents, settings.dailyGoal));
    if (current < c.target) return;
    claimRow(id);
    log({ type: 'challenge', ref: c.id, value: c.reward });
    popReward(`+${c.reward} XP · ${c.title}!`, '#FFC531');
    celebrate();
    if (settings.sound) playWin();
  };
  const claimQuest = (q: QuestChain) => {
    const id = `quest:${q.id}`;
    if (claimedGame.has(id)) return;
    if (!q.steps.every(s => s.metric(events) >= s.target)) return;
    claimRow(id);
    log({ type: 'quest', ref: q.id, value: q.reward });
    popReward(`+${q.reward} XP · ${q.title} complete!`, '#B79CFF');
    celebrate();
    if (settings.sound) playWin();
  };
  const buyItem = (item: ShopItem) => {
    if (ownedItems.has(item.id) || progress.xp < item.price) return;
    if (item.needQuest && !claimedGame.has(`quest:${item.needQuest}`)) return;
    claimRow(`item:${item.id}`);
    claimRow(`equipped:${item.id}`);
    log({ type: 'shop', ref: item.id, value: item.price });
    popReward(`${item.name} unlocked!`, '#B79CFF');
    if (settings.sound) playWin();
  };
  const equipItem = (item: ShopItem) => {
    if (!ownedItems.has(item.id) || equippedItem === item.id) return;
    claimRow(`equipped:${item.id}`);
    if (settings.sound) playPop();
    showToast(`${item.name} equipped. Looking sharp, Pip!`);
  };
  const lockedShopItems = useMemo(() => new Set(SHOP_ITEMS.filter(i => i.needQuest && !claimedGame.has(`quest:${i.needQuest}`)).map(i => i.id)), [claimedGame]);
  const claimPassTier = (tierIdx: number, reward: number, label: string) => {
    const id = `pass:${passKey(now)}:${tierIdx}`;
    if (claimedGame.has(id)) return;
    claimRow(id);
    log({ type: 'challenge', ref: `grove-pass-${tierIdx}`, value: reward });
    popReward(`+${reward} XP \u00b7 Grove Pass ${label}!`, '#2E9D6B');
    celebrate();
    if (settings.sound) playWin();
  };
  const eggId = `egg:${weekKey(now)}`;
  const claimEgg = () => {
    if (claimedGame.has(eggId)) return;
    claimRow(eggId);
    log({ type: 'challenge', ref: 'mystery-egg', value: 60 });
    popReward('\ud83d\udc23 Something hatched!', '#FFC531');
    celebrate();
    if (settings.sound) playWin();
  };
  const fixDoctor = () => {
    if (!doctor.orphans) return;
    const ids = new Set(raw.map(i => i.id));
    setEvents(p => p.filter(e => !e.itemId || ids.has(e.itemId)));
    for (const id of doctor.orphanIds) void db.remove('events', id);
    showToast(`Cleaned up ${doctor.orphans} stray event${doctor.orphans === 1 ? '' : 's'}.`);
  };
  const STREAK_MILESTONES = [7, 14, 30, 50, 100];
  const prevStreakRef = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const prev = prevStreakRef.current;
    prevStreakRef.current = streak;
    if (streak <= 0) return;
    const fresh = STREAK_MILESTONES.filter(x => streak >= x && !game.some(g => g.id === `milestone:streak:${x}`));
    if (fresh.length === 0) return;
    for (const x of fresh) claimRow(`milestone:streak:${x}`);
    const hits = prev === null ? [] : fresh.filter(x => x > prev);
    if (hits.length === 0) return;
    const m = Math.max(...hits);
    log({ type: 'challenge', ref: `streak-${m}`, value: m * 5 });
    popReward(`🔥 ${m}-day streak!`, '#E8601C');
    celebrate();
    if (settings.sound) playWin();
    showToast(`${m} days in a row — unreal. Your streak card is ready to download in Pip & Badges.`);
    if (m === 7 || m === 30 || m === 100) setTimeout(() => setJournalAsk(m), 1200);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, streak, game]);
  const toggleRestDay = () => {
    if (restToday) {
      const ev = events.find(e => e.type === 'rest' && e.at >= todayStart);
      if (ev) { setEvents(p => p.filter(e => e.id !== ev.id)); void db.remove('events', ev.id); }
      showToast('Rest day ended. Back in the sky!');
      return;
    }
    log({ type: 'rest' });
    if (settings.sound) playPop();
    popReward('Streak protected', '#3B82F6');
    showToast('Rest day saved. Your streak stays safe while you recharge.');
  };
  const saveReview = (r: Omit<WeeklyReview, 'id' | 'createdAt'>) => {
    const rec: WeeklyReview = { ...r, id: uid(), createdAt: Date.now() };
    setReviews(prev => [rec, ...prev]);
    void db.put('reviews', rec);
    log({ type: 'review' });
    celebrate();
    popReward('+40 XP · Weekly Review!', '#FF6B2C');
    showToast('Weekly review saved to your local flight log.');
  };
  const updateSettings = (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    void db.put('settings', next);
  };

  /* ---------- health ---------- */
  const editHealth = (patch: Partial<HealthValues>) => {
    setHealthEdit(current => ({
      day: todayStart,
      values: { ...(current?.day === todayStart ? current.values : savedHealth), ...patch },
    }));
  };
  const saveHealth = (values: HealthValues) => {
    if (Object.values(values).every(value => value === null)) {
      if (todayLog) {
        setHealth(previous => previous.filter(entry => entry.day !== todayStart));
        void db.remove('health', todayLog.id);
      }
      return;
    }
    const rec: HealthLog = {
      ...values, id: todayLog?.id ?? `health-${todayStart}`, day: todayStart, updatedAt: Date.now(),
    };
    setHealth(previous => [rec, ...previous.filter(entry => entry.day !== rec.day)]);
    void db.put('health', rec);
    const readings = [['water', values.water], ['move', values.moveMin], ['sleep', values.sleepHours], ['meds', values.medsTaken ? 1 : null]] as const;
    for (const [type, value] of readings) {
      if (value === null || value <= 0 || events.some(e => e.type === type && e.at >= todayStart)) continue;
      log({ type, value });
    }
  };
  const quickLog = (kind: 'water' | 'move' | 'outside') => {
    const field = kind === 'water' ? 'water' : kind === 'move' ? 'moveMin' : 'outsideMin';
    const amount = kind === 'water' ? 1 : 10;
    const value = Math.min(HEALTH_LIMITS[field], (healthDraft[field] ?? 0) + amount);
    // Keep unsaved changes in the rest of the form when using a one-tap log.
    const nextSaved = { ...savedHealth, [field]: value };
    const nextDraft = { ...healthDraft, [field]: value };
    saveHealth(nextSaved);
    setHealthEdit(sameHealthValues(nextDraft, nextSaved) ? null : { day: todayStart, values: nextDraft });
    showToast(kind === 'water' ? 'Water updated.' : kind === 'move' ? 'Movement updated.' : 'Daylight updated.');
  };

  /* ---------- ten new things ---------- */
  const toggleStar = (id: string) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    if (!cur.starred && todaysThree.length >= 3) { showToast('Three is the magic number. Unstar one first.'); return; }
    patchItem(id, { starred: cur.starred ? undefined : true });
    if (!cur.starred) { if (settings.sound) playPop(); showToast('Added to today’s three.'); }
  };
  const logAdhocWin = (title: string) => {
    const base = makeItem({ title, type: 'todo', domain: 'Life Admin', energy: 'Low Spoon', timeEstimateMin: 5, plan: 'today' });
    const ts = Date.now();
    const done: SanctuaryItem = { ...base, status: 'Completed', completedAt: ts, updatedAt: ts };
    setRaw(prev => [done, ...prev]);
    void db.put('items', done);
    log({ type: 'created', itemId: done.id, domain: done.domain, energy: done.energy, itemType: 'todo' });
    log({ type: 'completed', itemId: done.id, domain: done.domain, energy: done.energy, itemType: 'todo' });
    celebrate();
    if (settings.sound) playWin();
    popReward('+25 XP · Win logged', '#2BB673');
    showToast(`Counted: ${title}`);
  };
  const setAnchorReminder = (id: string, time: string | null) => {
    const a = anchors.find(x => x.id === id);
    if (!a) return;
    const next = { ...a, remindAt: time };
    setAnchors(prev => prev.map(x => (x.id === id ? next : x)));
    void db.put('anchors', next);
    if (time) {
      try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission(); } catch { /* ignore */ }
      showToast(`I’ll nudge you daily at ${time}.`);
    }
  };
  const pairSound = (item: ItemView) => { setSpotlightId(item.id); setFocusOpen(true); setMoodMusic('lofi'); relax.play('lofi', 0.5); };
  const addFirstStep = (id: string, text: string) => {
    const cur = raw.find(i => i.id === id);
    if (!cur) return;
    patchItem(id, { steps: [{ id: uid(), text, done: false }, ...cur.steps] });
    showToast('Step one is written. Start there.');
  };
  const planTomorrow = (picked: ItemView[]) => {
    const due = planToDue('tomorrow', Date.now());
    for (const p of picked) {
      const cur = raw.find(i => i.id === p.id);
      if (!cur) continue;
      const u = { ...cur, dueAt: due, starred: true, updatedAt: Date.now() };
      setRaw(prev => prev.map(x => (x.id === u.id ? u : x)));
      void db.put('items', u);
    }
    if (settings.sound) playPop();
    showToast(`Tomorrow’s three is set: ${picked.length} goal${picked.length === 1 ? '' : 's'}. Nothing to decide in the morning.`);
  };
  const logScreens = (minutes: number) => {
    const next = { ...savedHealth, lateScreensMin: minutes };
    saveHealth(next);
    setHealthEdit(null);
    showToast('Saved to today’s check-in.');
  };
  const exportIcs = () => {
    const n = downloadIcs(items);
    showToast(n ? `Calendar file downloaded with ${n} goal${n === 1 ? '' : 's'}.` : 'No upcoming goals with dates to export yet.');
  };

  /* ---------- planner actions ---------- */
  const applyPlan = () => {
    let n = 0;
    for (const t of plan.tasks) {
      if (t.suggestedHour === null) continue;
      const cur = raw.find(i => i.id === t.item.id);
      if (!cur) continue;
      const updated = { ...cur, scheduledHour: t.suggestedHour, updatedAt: Date.now() };
      setRaw(prev => prev.map(x => (x.id === updated.id ? updated : x)));
      void db.put('items', updated);
      n += 1;
    }
    if (settings.sound) playPop();
    showToast(n ? `Planned ${n} goal${n === 1 ? '' : 's'} onto your timeline.` : 'Nothing to place right now.');
  };
  const clearSlots = () => {
    const slotted = raw.filter(i => typeof i.scheduledHour === 'number');
    for (const cur of slotted) {
      const updated = { ...cur, scheduledHour: null, updatedAt: Date.now() };
      setRaw(prev => prev.map(x => (x.id === updated.id ? updated : x)));
      void db.put('items', updated);
    }
    showToast(slotted.length ? `Cleared ${slotted.length} time slot${slotted.length === 1 ? '' : 's'}.` : 'No time slots to clear.');
  };
  const moveTomorrow = (id: string) => { setPlan(id, 'tomorrow'); showToast('Moved to tomorrow.'); };
  const planForDay = (day: number) => {
    const d = new Date(day);
    const text = (typeof window !== 'undefined' && typeof window.prompt === 'function') ? window.prompt(`Add a goal for ${d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}?`) : null;
    if (!text || !text.trim()) return;
    const it = addItem({ title: text.trim(), type: 'todo', domain: capDomain, energy: capEnergy, timeEstimateMin: capTime, plan: 'someday' });
    const updated: SanctuaryItem = { ...it, dueAt: endOfDay(day), updatedAt: Date.now() };
    setRaw(prev => prev.map(x => (x.id === updated.id ? updated : x)));
    void db.put('items', updated);
    log({ type: 'created', itemId: updated.id, domain: updated.domain, energy: updated.energy, itemType: 'todo' });
    showToast('Goal added to that day.');
  };

  /* ---------- boosters ---------- */
  const openBooster = (id: BoosterId) => {
    if (id === 'transition') {
      const from = lastCompletedId.current ? items.find(i => i.id === lastCompletedId.current) ?? null : null;
      setTransitionFrom(from);
    }
    setBooster(id);
  };
  const bodyDoubleSession = (minutes: number) => {
    const target = nextUp;
    if (target) {
      const cur = raw.find(i => i.id === target.id);
      if (cur) patchItem(cur.id, { focusMinutesLogged: cur.focusMinutesLogged + minutes });
    }
    log({ type: 'bodydouble', itemId: target?.id, value: minutes, domain: target?.domain, energy: target?.energy });
    popReward(`+${minutes * 2} XP · ${minutes}m together`, '#3B82F6');
  };
  const finishDumpSprint = (count: number) => {
    log({ type: 'dumpsprint', value: count });
    celebrate();
    popReward(`+${15 + count * 3} XP · ${count} caught`, '#E9A800');
    showToast(`${count} thought${count === 1 ? '' : 's'} safely in your inbox. Triage when ready.`);
  };
  const claimDopamine = (what: string) => {
    log({ type: 'dopamine', ref: what });
    popReward('+8 XP · Reward chosen', '#EC4899');
    showToast(`Enjoy: ${what}. You picked it on purpose.`);
  };
  const finishTransition = (note: string) => {
    log({ type: 'transition' });
    if (note && transitionFrom) {
      const cur = raw.find(i => i.id === transitionFrom.id);
      if (cur) patchItem(cur.id, { snippet: cur.snippet ? `${cur.snippet}\n${note}` : note });
    } else if (note) {
      addItem({ title: note, type: 'note', domain: 'Quick Capture', energy: 'Low Spoon', timeEstimateMin: 2, plan: 'someday' });
    }
    popReward('+6 XP · Switched cleanly', '#2BB673');
    if (nextUp) openFocus(nextUp);
  };
  const useFreeze = () => {
    log({ type: 'freeze' });
    popReward('Streak frozen', '#5BB8FF');
    showToast('Today is covered. Your streak is safe.');
  };
  const pickFromWheel = (item: ItemView) => {
    log({ type: 'shuffle', itemId: item.id });
    setSpotlightId(item.id);
    setFocusOpen(true);
  };

  /* ---------- onboarding, example, backup ---------- */
  const finishOnboarding = (r: OnboardResult) => {
    const s: AppSettings = { ...settings, name: r.name.trim().slice(0, 30), dailyGoal: r.dailyGoal, onboarded: true, firstDay: settings.firstDay ?? startOfDay(Date.now()) };
    const ts = Date.now();
    if (r.example) {
      const ex = makeExample(ts);
      void db.replace({ items: ex.items, events: ex.events, anchors: ex.anchors, reviews: [], settings: s });
      setRaw(ex.items); setEvents(ex.events); setAnchors(ex.anchors); setReviews([]);
      skipLevelJump.current = true;
    } else {
      const made = r.firstGoals.map(title => makeItem({ title, type: 'todo', domain: 'Quick Capture', energy: 'Medium Flow', timeEstimateMin: 15, plan: 'today' }));
      const evs: ActivityEvent[] = made.map(m => ({ id: uid(), type: 'created', at: m.createdAt, itemId: m.id, domain: m.domain, energy: m.energy, itemType: m.type }));
      const anc: Anchor[] = r.anchors.map((title, k) => ({ id: uid(), title, color: ANCHOR_COLORS[k % ANCHOR_COLORS.length], createdAt: ts }));
      void db.replace({ items: made, events: evs, anchors: anc, reviews: [], settings: s });
      setRaw(made); setEvents(evs); setAnchors(anc); setReviews([]);
    }
    setSettings(s);
    setNow(ts);
    showToast(r.example ? 'Example week loaded. Remove it any time in Settings.' : r.firstGoals.length ? 'Saved. Your goals are on the list.' : 'Saved. Add a goal whenever one appears.');
    if (!r.example) { setView('all'); setTourStep(0); setTourOpen(true); }
  };
  const loadExample = () => {
    const ex = makeExample(Date.now());
    const have = new Set(anchors.map(a => a.title));
    const next: Snapshot = {
      items: [...ex.items, ...raw],
      events: [...events, ...ex.events].sort((a, b) => a.at - b.at),
      anchors: [...anchors, ...ex.anchors.filter(a => !have.has(a.title))],
      reviews,
      health,
      game,
      settings,
    };
    void db.replace(next);
    setRaw(next.items); setEvents(next.events); setAnchors(next.anchors);
    skipLevelJump.current = true;
    showToast('Example week loaded. Remove it any time in Settings.');
  };
  const removeExample = () => {
    const exIds = new Set(raw.filter(i => i.source === 'example').map(i => i.id));
    const exAnchors = new Set(anchors.filter(a => a.source === 'example').map(a => a.id));
    const next: Snapshot = {
      items: raw.filter(i => i.source !== 'example'),
      events: events.filter(e => e.source !== 'example' && !(e.itemId && exIds.has(e.itemId)) && !(e.ref && exAnchors.has(e.ref))),
      anchors: anchors.filter(a => a.source !== 'example'),
      reviews,
      health,
      game,
      settings,
    };
    void db.replace(next);
    setRaw(next.items); setEvents(next.events); setAnchors(next.anchors);
    showToast('Example data removed. Your own entries are untouched.');
  };
  const buildBackupText = () => JSON.stringify({ app: 'flow', version: 3, exportedAt: new Date().toISOString(), items: raw, events, anchors, reviews, health, game, settings }, null, 2);
  const readBackupLog = () => {
    try { setBackupLog(JSON.parse(localStorage.getItem('flow-backup-history') ?? '[]')); } catch { setBackupLog([]); }
  };
  useEffect(() => { if (settingsOpen) readBackupLog(); }, [settingsOpen]);
  const recordBackup = (kind: 'export' | 'import', enc: boolean) => {
    try {
      const list: Array<{ at: number; kind: string; enc: boolean }> = JSON.parse(localStorage.getItem('flow-backup-history') ?? '[]');
      list.unshift({ at: Date.now(), kind, enc });
      localStorage.setItem('flow-backup-history', JSON.stringify(list.slice(0, 10)));
    } catch { /* storage may be unavailable */ }
  };
  const exportBackup = () => { setPwValue(''); setPwSheet('export'); };
  const downloadEncrypted = async (password: string) => {
    try {
      const cipher = await encryptBackupText(buildBackupText(), password);
      const blob = new Blob([cipher], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      try { localStorage.setItem('flow-last-backup', String(Date.now())); recordBackup('export', true); } catch { /* storage may be unavailable */ }
      showToast('Encrypted backup downloaded. The password cannot be recovered \u2014 keep it safe.');
    } catch { showToast('Could not create the backup in this browser.'); }
  };
  const applyImportData = async (data: { items?: unknown[]; events?: unknown[]; anchors?: unknown[]; reviews?: unknown[]; health?: unknown[]; game?: unknown[]; settings?: Partial<AppSettings> }) => {
    if (!data || !Array.isArray(data.items)) throw new Error('not a flow backup');
    await db.replace({
      items: data.items as SanctuaryItem[],
      events: (data.events ?? []) as ActivityEvent[],
      anchors: (data.anchors ?? []) as Anchor[],
      reviews: (data.reviews ?? []) as WeeklyReview[],
      health: (data.health ?? []) as HealthLog[],
      game: (data.game ?? []) as GameRow[],
      settings: cleanSettings({ ...settings, onboarded: true, ...(data.settings ?? {}) }),
    });
    const s = db.snapshot;
    setRaw(s.items); setEvents(s.events); setAnchors(s.anchors); setReviews(s.reviews); setHealth(s.health); setGame(s.game); setSettings(s.settings);
    setHealthEdit(null);
    showToast(`Imported ${s.items.length} goals and notes.`);
  };
  const importBackup = async (file: File) => {
    try {
      const text = await file.text();
      if (isEncryptedBackup(text)) { setPendingEnc(text); setPwValue(''); setPwSheet('import'); return; }
      recordBackup('import', false);
      await applyImportData(JSON.parse(text));
    } catch { showToast('That file is not a flow backup.'); }
  };
  const confirmPw = async () => {
    if (pwValue.length < 4) { showToast('Use at least 4 characters.'); return; }
    if (pwSheet === 'export') { setPwSheet(null); await downloadEncrypted(pwValue); return; }
    if (pwSheet === 'import' && pendingEnc) {
      try {
        const plain = await decryptBackupText(pendingEnc, pwValue);
        setPwSheet(null); setPendingEnc(null);
        recordBackup('import', true);
        await applyImportData(JSON.parse(plain));
      } catch { showToast('Wrong password \u2014 the backup stays locked.'); }
    }
  };
  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['id', 'title', 'type', 'status', 'domain', 'energy', 'estimate_min', 'focus_min', 'created_at'],
      ...raw.map(i => [i.id, i.title, i.type, i.status, i.domain, i.energy, i.timeEstimateMin, i.focusMinutesLogged ?? 0, new Date(i.createdAt).toISOString()]),
    ];
    const csv = rows.map(r => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `flow-data-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Spreadsheet-friendly CSV downloaded.');
  };

  const wipe = async () => {
    await db.wipe();
    setRaw([]); setEvents([]); setAnchors([]); setReviews([]); setHealth([]); setGame([]);
    setHealthEdit(null);
    setSettings({ ...DEFAULT_SETTINGS, theme: settings.theme, sound: settings.sound, reduceMotion: settings.reduceMotion });
    setSettingsOpen(false); setSelectedDay(null); setHourFilter(null); setDomainFilter('All'); setEnergyFilter('All'); setActiveTag(null); setTab('all'); setQuery('');
    showToast('Everything erased. Fresh start.');
  };

  /* ---------- focus & capture ---------- */
  const openFocus = (item?: ItemView | null, preset?: number) => {
    const target = item ?? nextUp;
    if (!target) { showToast('Add a goal first, then focus on it.'); focusCapture(); return; }
    setSpotlightId(target.id);
    setFocusPreset(preset ?? null);
    setFocusOpen(true);
  };
  const plantTree = () => {
    if (nextUp) { openFocus(); return; }
    const it = addItem({ title: 'Free focus session', type: 'todo', domain: 'Quick Capture', energy: 'Medium Flow', timeEstimateMin: 30, plan: 'today' });
    setSpotlightId(it.id);
    setFocusPreset(30);
    setFocusOpen(true);
  };
  const cycleNext = () => {
    if (!nextUp) return;
    const pool = [...todayOpen, ...openTodos.filter(v => !todayOpen.some(t => t.id === v.id))].filter(v => v.id !== nextUp.id);
    if (pool.length === 0) { setFocusOpen(false); return; }
    setSpotlightId(pool[0].id);
  };
  const onMoodAction = (kind: MoodAction) => {
    if (kind === 'quick') goList('quick_wins');
    else if (kind === 'nudge') goList('nudge');
    else if (kind === 'focus') goList('todo');
    else openFocus();
  };
  const capParsed = useMemo(() => parseCapture(capTitle), [capTitle]);
  const submitCapture = (e: FormEvent) => {
    e.preventDefault();
    const title = capTitle.trim();
    if (!title) return;
    const type = capParsed.type ?? capType;
    const plan = capParsed.plan ?? capPlan;
    addItem({ title: capParsed.title, type, domain: capDomain, energy: capParsed.energy ?? capEnergy, timeEstimateMin: capParsed.minutes ?? capTime, plan, repeat: capRepeat, tags: capParsed.tags });
    setCapTitle('');
    setCapRepeat('none');
    if (settings.sound) playPop();
    const where = plan === 'today' ? 'Added to today.' : plan === 'tomorrow' ? 'Added to tomorrow.' : 'Saved for someday.';
    showToast(type === 'note' ? 'Parked in your inbox. Sort it later.' : capParsed.understood.length ? `${where} Understood: ${capParsed.understood.join(' · ')}.` : where);
  };

  /* ---------- keyboard shortcuts ---------- */
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [view]);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (!settings.onboarded || tourOpen) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setCmdOpen(o => !o);
      return;
    }
    if (e.key === 'Escape') {
      if (levelUp !== null) { setLevelUp(null); return; }
      if (focusOpen) { setFocusOpen(false); return; }
      if (aiOpen) { setAiOpen(false); return; }
      if (reportOpen) { setReportOpen(false); return; }
    }
    if (focusOpen || triageOpen || settingsOpen || breatheOpen || reviewOpen || cmdOpen || booster !== null || levelUp !== null || aiOpen || reportOpen || shortcutsOpen || journalAsk !== null || pwSheet !== null) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '?') { e.preventDefault(); setShortcutsOpen(true); return; }
    const k = e.key.toLowerCase();
    if (k === 'n') { e.preventDefault(); focusCapture(); }
    else if (k === '/') { e.preventDefault(); document.getElementById('task-search')?.focus(); }
    else if (k === 'f') { e.preventDefault(); openFocus(); }
    else if (k === 'b') { e.preventDefault(); setBreatheOpen(true); }
    else if (k === 'd') { e.preventDefault(); openBooster('dump'); }
    else if (k === 's') { e.preventDefault(); openBooster('shuffle'); }
    else if (k === 'w') { e.preventDefault(); openBooster('bodydouble'); }
    else if (k === 't') updateSettings({ theme: isDark ? 'light' : 'dark' });
    else if (['1', '2', '3', '4'].includes(k)) { setDateRange(RANGES[Number(k) - 1]); setSelectedDay(null); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  /* ---------- tour ---------- */
  const startTour = (step = 0) => {
    returnToGuide.current = view === 'guide';
    setMusicOpen(false);
    setView('all');
    setTourStep(step);
    setTourOpen(true);
  };
  const closeTour = () => {
    setTourOpen(false);
    if (returnToGuide.current) {
      returnToGuide.current = false;
      setView('guide');
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => document.getElementById('guide-start')?.focus({ preventScroll: true }));
    }
  };

  /* ---------- render ---------- */
  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="pop text-center">
          <span className="mx-auto flex w-14 h-14 items-center justify-center rounded-[14px] bg-[var(--ink)] text-[var(--bg)] text-2xl font-semibold">f<span className="text-[var(--accent)]">.</span></span>
          <p className="mt-4 text-sm font-medium text-[var(--ink2)]">Opening your flow…</p>
        </div>
      </div>
    );
  }
  if (!settings.onboarded) {
    return (
      <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
        {!introActive && <Onboarding image={heroImg} captureImage={captureImg} wellbeingImage={calmImg} onFinish={finishOnboarding} />}
        <AnimatePresence>{introActive && <Intro key="intro" quiet={settings.reduceMotion} onDone={finishIntro} />}</AnimatePresence>
      </MotionConfig>
    );
  }

  const hasActivity = hourEvents.some(e => e.type === 'completed' || e.type === 'created' || e.type === 'focus');
  const hasRangeActivity = segEvents.length > 0;
  const dateLabel = new Date(now).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const remainingMin = todayOpen.reduce((a, v) => a + v.timeEstimateMin, 0);
  const hasFilters = domainFilter !== 'All' || energyFilter !== 'All' || hourFilter !== null || selectedDay !== null || activeTag !== null;
  const resetFilters = () => { setDomainFilter('All'); setEnergyFilter('All'); setHourFilter(null); setSelectedDay(null); setActiveTag(null); };
  const stats: DataStats = { items: raw.length, events: events.length, anchors: anchors.length, reviews: reviews.length, backend, error: dbError, example: hasExample };
  const hourLabel = hourFilter !== null ? fmtHour(hourFilter) : '';
  const emptyBtn = 'inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[13px] font-medium text-[var(--ink2)] hover:text-[var(--ink)] cursor-pointer transition-all hover:border-[var(--ink3)]';

  const showToday = view === 'all' || view === 'today';
  const showFocus = view === 'focus';
  const showForest = view === 'forest';
  const showSchedule = view === 'schedule';
  const showPlanner = view === 'schedule' || view === 'today';
  const showCalendar = view === 'calendar';
  const showHealth = view === 'health' || view === 'all';
  const showAnalytics = view === 'all' || view === 'analytics';
  const showPip = view === 'pip';
  const showList = view === 'all' || view === 'today' || view === 'analytics' || view === 'schedule' || view === 'calendar';
  const showGuide = view === 'guide';

  const focusParallax = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    e.currentTarget.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  };
  const focusParallaxReset = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--px', '0');
    e.currentTarget.style.setProperty('--py', '0');
  };

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
        <SkyBackdrop />
        {!introActive && (
        <main className="cascade mx-auto max-w-[1120px] px-4 sm:px-6 py-4 sm:py-7 space-y-4 sm:space-y-5">
          {view === 'health' || showGuide ? (
            <header className="flex items-center justify-between gap-4">
              <button type="button" onClick={() => setView('all')} aria-label="flow. dashboard" className="display cursor-pointer text-[26px] leading-none tracking-tight">
                flow<span className="text-[var(--accent)]">.</span>
              </button>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Open Pip AI" onClick={() => setAiOpen(true)}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-[var(--ink2)] hover:bg-[var(--surface2)]"><Sparkles size={17} /></button>
                <button type="button" aria-label={musicOpen ? 'Close music' : 'Play relaxing music'} aria-expanded={musicOpen} onClick={() => setMusicOpen(open => !open)}
                  className={`grid h-10 w-10 cursor-pointer place-items-center rounded-lg hover:bg-[var(--surface2)] ${moodMusic === 'off' ? 'text-[var(--ink2)]' : 'text-[var(--accent-deep)]'}`}><Music size={17} /></button>
                <button type="button" aria-label="Quick actions" onClick={() => setCmdOpen(true)} className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-[var(--ink2)] hover:bg-[var(--surface2)]"><Command size={17} /></button>
                <button type="button" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-[var(--ink2)] hover:bg-[var(--surface2)]">{isDark ? <Sun size={17} /> : <Moon size={17} />}</button>
                <button type="button" aria-label="Header settings" onClick={() => setSettingsOpen(true)} className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-[var(--ink2)] hover:bg-[var(--surface2)]"><Settings size={17} /></button>
              </div>
            </header>
          ) : (
          <div>
          <HeroHeader
            image={craft.image}
            craft={craft.name}
            greeting={`${greeting()}${settings.name ? `, ${settings.name}` : ''}!`}
            subtitle={[
              t.goalsLeftToday(todayOpen.length),
              streak > 0 ? `${streak}-day streak` : null,
              dayN ? t.dayOfJourney(dayN) : null,
              `${season.name} ${season.emoji}`,
            ].filter(Boolean).join(' · ')}
            remainingCount={todayOpen.length}
            remainingMin={remainingMin}
            todayDone={winsToday}
            todayTotal={settings.dailyGoal}
            level={progress.level}
            rank={progress.rank}
            restToday={restToday}
            isDark={isDark}
            onToggleDark={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
            onCalm={() => openFocus()}
            onBreathe={() => setBreatheOpen(true)}
            onCommand={() => setCmdOpen(true)}
            onSettings={() => setSettingsOpen(true)}
            onBadges={() => setView('pip')}
            onAi={() => setAiOpen(true)}
          />
          </div>
          )}

          {/* Sliding View Switcher — ADHD progressive disclosure */}
          <nav ref={viewNav} aria-label="Dashboard sections" className="view-nav sticky top-2 z-30 card p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar bg-[var(--surface)]/85 backdrop-blur-md">
            {VIEWS.map(v => {
              const Icon = v.icon;
              const active = view === v.id;
              return (
                <motion.button
                  key={v.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    if (view === v.id) return;
                    setView(v.id);
                  }}
                  className={`view-tab relative shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium cursor-pointer transition-colors ${active ? 'text-[var(--bg)]' : 'text-[var(--ink2)] hover:text-[var(--ink)]'}`}
                >
                  {active && (
                    <motion.span
                      layoutId="view-pill"
                      transition={{ type: 'spring', duration: 0.34, bounce: 0.14 }}
                      className="absolute inset-0 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  <motion.span key={active ? 'on' : 'off'} initial={{ scale: active ? 0.6 : 1 }} animate={{ scale: 1 }} transition={MOMENTUM} className="relative z-10 flex">
                    <Icon className="view-tab-icon w-4 h-4" />
                  </motion.span>
                  <span className="relative z-10">{v.id === 'all' ? t.dashboard : t[v.id]}</span>
                </motion.button>
              );
            })}
          </nav>

          <AnimatePresence>
            {showWelcomeBack && (
              <WelcomeBack key="wb" days={awayDays} image={wavingImg}
                onPlan={() => { updateSettings({ welcomeBackDay: todayStart }); setView('schedule'); window.scrollTo({ top: 0, behavior: 'instant' }); }}
                onOneGoal={() => { updateSettings({ welcomeBackDay: todayStart }); focusCapture(); }}
                onDismiss={() => updateSettings({ welcomeBackDay: todayStart })} />
            )}
          </AnimatePresence>

          <motion.div key={view} initial={{ opacity: 0, y: 18, scale: 0.996 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING} className="space-y-4 sm:space-y-5">

          {/* Today + Anchors + Mood */}
          {showToday && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 items-stretch">
              <TodayCard
                wins={winsToday} goal={settings.dailyGoal} streak={streak} best={best} restToday={restToday}
                todayOpen={todayOpen} onStart={item => openFocus(item)} onToggle={toggleComplete}
                onShrink={quickShrinkFromToday} onAdd={focusCapture} onToggleRest={toggleRestDay}
                three={todaysThree} onLogWin={logAdhocWin} onStuck={item => setCoachFor(item)} onWindDown={openWindDown}
                inboxCount={inboxNotes.length} onTriage={() => setTriageOpen(true)} dateLabel={dateLabel}
              />
              <AnchorsCard anchors={anchors} doneIds={anchorData.doneToday} streaks={anchorData.streaks} onToggle={toggleAnchor} onAdd={addAnchor} onRemove={removeAnchor} onRemind={setAnchorReminder} />
              <MoodPanel mood={mood} week={weekMood} onMood={i => { log({ type: 'mood', value: i }); if (settings.sound) playPop(); popReward('+5 XP · Checked in', '#E9A800'); }} onAction={onMoodAction} />
            </div>
          )}

          {showToday && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 items-start">
              <div className="lg:col-span-2">
                <HabitTracker anchors={anchors} events={events} now={now} tokens={tokens.available}
                  onToggle={toggleAnchor} onFreeze={freezeAnchor} onTarget={setAnchorTarget} />
              </div>
              <div data-tour="boosters" className="lg:pt-1"><BoosterBar onOpen={openBooster} freezeAvailable={tokens.available} hyperfocusMin={hyperfocusMin} /></div>
            </div>
          )}

          {showToday && (
            <section className="card p-5" aria-label="Routine templates">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 shrink-0 rounded-full bg-[var(--green-soft)] text-[var(--green)] flex items-center justify-center"><Sunrise className="w-5 h-5" /></span>
                <div className="min-w-0">
                  <p className="eyebrow">{t.routines}</p>
                  <p className="text-[13px] font-bold text-[var(--ink2)]">{t.routinesSub}</p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ROUTINES.map(r => {
                  const added = claimedGame.has(`routine:${r.id}`);
                  return (
                    <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                      className="flex flex-col rounded-[16px] border border-[var(--line)] bg-[var(--surface2)] p-4">
                      <p className="text-[14px] font-semibold text-[var(--ink)]">{r.name}</p>
                      <p className="mono mt-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--ink3)]">{r.when}</p>
                      <p className="mt-1.5 text-[12px] leading-relaxed font-medium text-[var(--ink2)]">{r.blurb}</p>
                      <ul className="mt-2.5 space-y-1">
                        {r.steps.map((s, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-[11.5px] font-bold text-[var(--ink2)]">
                            <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${s.kind === 'anchor' ? 'bg-[var(--green)]' : 'bg-[var(--accent)]'}`} />
                            <span className="min-w-0 truncate">{s.title}</span>
                          </li>
                        ))}
                      </ul>
                      <button type="button" onClick={() => applyRoutine(r)}
                        className={`mt-3 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold cursor-pointer transition-all self-start ${added ? 'bg-[var(--green-soft)] text-[var(--green)]' : 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-85'}`}>
                        {added ? <><Check className="w-3.5 h-3.5" strokeWidth={3} /> {t.added}</> : <><Plus className="w-3.5 h-3.5" /> {t.addRitual}</>}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Quick capture: one line for the thought, a quiet line beneath for the options */}
          {(view === 'all' || view === 'today' || view === 'schedule') && (
            <form onSubmit={submitCapture} data-tour="capture" className="card pop p-4 sm:p-5">
              <label htmlFor="capture-input" className="eyebrow">Add something</label>
              <div className="mt-2 flex items-center gap-3">
                <input id="capture-input" value={capTitle} onChange={e => setCapTitle(e.target.value)}
                  placeholder={capType === 'todo' ? 'Try “Email Sam tomorrow 10m !high #work”' : 'Park a thought. Sort it later.'}
                  className="display min-w-0 flex-1 bg-transparent text-[17px] leading-tight text-[var(--ink)] outline-none placeholder:text-[var(--ink3)]" />
                {voice.supported && (
                  <button type="button" onClick={voice.toggle} aria-label={voice.listening ? 'Stop listening' : 'Voice capture'} title={voice.listening ? 'Stop' : 'Speak instead of typing'}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors ${voice.listening ? 'bg-[var(--red)] text-white mic-pulse' : 'bg-[var(--surface2)] text-[var(--ink2)] hover:text-[var(--ink)]'}`}>
                    <Mic className="h-4 w-4" />
                  </button>
                )}
                <button type="submit" disabled={!capTitle.trim()}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[14px] font-medium text-white cursor-pointer transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35">
                  Add <CornerDownLeft className="hidden h-3.5 w-3.5 sm:block" />
                </button>
              </div>
              {capParsed.understood.length > 0 && (
                <p className="fade mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--ink3)]" aria-live="polite">
                  Understood:
                  {capParsed.understood.map(u => <span key={u} className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink2)]">{u}</span>)}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-[var(--line)] pt-4">
                <Seg options={[{ value: 'todo', label: 'Goal' }, { value: 'note', label: 'Note' }]} value={capType} onChange={setCapType} ariaLabel="Type" />
                {capType === 'todo' && (
                  <>
                    <Seg options={[{ value: 'today', label: 'Today' }, { value: 'tomorrow', label: 'Tomorrow' }, { value: 'someday', label: 'Someday' }]} value={capPlan} onChange={setCapPlan} ariaLabel="When" />
                    <Select ariaLabel="Repeat" value={capRepeat} onChange={v => setCapRepeat(v as RepeatFreq)} options={REPEATS.map(r => ({ value: r, label: r === 'none' ? 'Once' : REPEAT_LABEL[r] }))} />
                  </>
                )}
                <Select ariaLabel="Area" value={capDomain} onChange={v => setCapDomain(v as DomainSegment)} options={DOMAINS.map(d => ({ value: d, label: d }))} />
                <Select ariaLabel="Energy" value={capEnergy} onChange={v => setCapEnergy(v as EnergyLevel)} options={ENERGIES.map(en => ({ value: en, label: en }))} />
                <Select ariaLabel="Minutes" value={String(capTime)} onChange={v => setCapTime(Number(v))} options={[5, 10, 15, 25, 45].map(m => ({ value: String(m), label: `${m} min` }))} mono />
              </div>
            </form>
          )}

          {/* Week strip */}
          {(showSchedule || showAnalytics || showPlanner) && (
            <div data-tour="week"><WeekStrip selectedDay={selectedDay} onSelectDay={setSelectedDay} doneByDay={weekDone} restByDay={weekRest} /></div>
          )}

          {showPlanner && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-start">
              <SmartPlanner
                plan={plan} padding={pad} restDay={restToday} isDark={isDark}
                onApply={applyPlan} onUnslot={clearSlots}
                onFocus={item => openFocus(item)} onComplete={toggleComplete}
                onShrink={id => { const v = items.find(i => i.id === id); if (v) shrinkItem(id, suggestMicroStarters(v.title, v.domain)[0]); }}
                onMoveTomorrow={moveTomorrow}
              />
              {showSchedule ? (
                <DayTimeline items={items} now={now} isDark={isDark} onSchedule={scheduleHour} onFocus={item => openFocus(item)} onComplete={toggleComplete} />
              ) : (
                <div className="card p-5">
                  <p className="eyebrow">Open timeline</p>
                  <h3 className="mt-1 text-[17px] font-semibold">Today's hours</h3>
                  <DayTimeline items={items} now={now} isDark={isDark} onSchedule={scheduleHour} onFocus={item => openFocus(item)} onComplete={toggleComplete} />
                </div>
              )}
            </div>
          )}

          {showCalendar && (
            <>
              <div className="flex justify-end -mb-2">
                <button type="button" onClick={printMonth} className={ghostBtn}><Printer className="w-4 h-4" /> Print this month</button>
              </div>
              <CalendarPanel
                weeks={calWeeks}
                monthLabel={new Date(calMonth.year, calMonth.month, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })}
                onPrev={() => setCalMonth(m => (m.month === 0 ? { year: m.year - 1, month: 11 } : { ...m, month: m.month - 1 }))}
                onNext={() => setCalMonth(m => (m.month === 11 ? { year: m.year + 1, month: 0 } : { ...m, month: m.month + 1 }))}
                onToday={() => { const d = new Date(); setCalMonth({ year: d.getFullYear(), month: d.getMonth() }); setCalSelected(startOfDay(now)); }}
                canToday={calMonth.month !== new Date().getMonth() || calMonth.year !== new Date().getFullYear()}
                selected={calSelected} onSelect={setCalSelected} now={now} onAddForDay={planForDay}
              />
              <div id="print-area" aria-hidden className="hidden">
                <h1>flow. — {new Date(calMonth.year, calMonth.month, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })}</h1>
                <table>
                  <thead><tr>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(dn => <th key={dn}>{dn}</th>)}</tr></thead>
                  <tbody>
                    {calWeeks.map((week, wi) => (
                      <tr key={wi}>
                        {week.map(cell => (
                          <td key={cell.day} className={cell.inMonth ? '' : 'out'}>
                            {new Date(cell.day).getDate()}
                            {cell.wins > 0 ? ` · ${cell.wins} win${cell.wins === 1 ? '' : 's'}` : ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {showHealth && (
            <>
              <HealthPanel
                series={hSeries} date={now} saved={todayLog !== null} pending={healthPending} draft={healthDraft}
                onDraft={editHealth}
                onSave={() => {
                  saveHealth(healthDraft);
                  setHealthEdit(null);
                  showToast(Object.values(healthDraft).every(value => value === null) ? 'Check-in cleared.' : 'Check-in saved.');
                }}
                onLogQuick={quickLog}
              />
              {(sleepNote || waterNote) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {sleepNote && <FindingCard label="Sleep and wins" title={sleepNote.title} body={sleepNote.body} />}
                  {waterNote && <FindingCard label="Water" title={waterNote.title} body={waterNote.body} />}
                </div>
              )}
              {correlations.length > 0 && (
                <section className="card p-5" aria-label="Habits that pay">
                  <p className="eyebrow !text-[var(--green)]">Habits that pay</p>
                  <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">Wins the day after each habit, from your own logs.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {correlations.map(c => {
                      const lift = c.onAvg - c.offAvg;
                      return (
                        <div key={c.key} className="rounded-[14px] bg-[var(--surface2)] p-3.5">
                          <p className="text-[13px] font-semibold text-[var(--ink)]">{c.label}</p>
                          <p className="display mono mt-1.5 text-[22px] font-extrabold leading-none text-[var(--ink)]">
                            {c.onAvg}<span className="text-[13px] font-bold text-[var(--ink3)]"> vs {c.offAvg}</span>
                          </p>
                          <p className={`mt-1.5 text-[11px] font-bold ${lift > 0 ? 'text-[var(--green)]' : 'text-[var(--ink3)]'}`}>
                            {lift > 0 ? `+${Math.round(lift * 10) / 10} wins the next day` : lift === 0 ? 'no clear lift yet' : `${Math.round(lift * 10) / 10} — small sample`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          {/* Focus studio: start a session, week at a glance, grove */}
          {showFocus && (
            <>
              <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
                <section
                  className={`card focus-scene ${season.cls} p-5 flex flex-col`}
                  aria-label="Start focus"
                  onPointerMove={settings.reduceMotion ? undefined : focusParallax}
                  onPointerLeave={focusParallaxReset}
                >
                  <p className="eyebrow !text-[var(--accent)]">{t.focusStudio}</p>
                  <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{t.oneThingOneRing}</h3>
                  {nextUp ? (
                    <>
                      <p className="mt-3 text-[15px] font-semibold text-[var(--ink)]">{nextUp.title}</p>
                      <p className="mono mt-1 text-xs font-bold text-[var(--ink3)]">{nextUp.domain} · {nextUp.energy} · ~{nextUp.timeEstimateMin}m</p>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => openFocus(nextUp)}
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer transition-all hover:opacity-90">
                          <Play className="h-4 w-4 fill-current" /> {t.startFocus}
                        </motion.button>
                        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => openFocus(nextUp, 2)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-[13px] font-semibold text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--accent)] hover:text-[var(--accent)]">
                          <Zap className="h-3.5 w-3.5" /> {t.justTwoMinutes}
                        </motion.button>
                      </div>
                      <p className="mt-2 text-[11px] font-bold text-[var(--ink3)]">Tip: the ⛶ inside focus is zen mode. Every 30 minutes plants a grove tree.</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 text-[13px] font-medium text-[var(--ink2)]">No goal is waiting right now. Add one and the ring is ready.</p>
                      <button type="button" onClick={focusCapture} className={`${ghostBtn} mt-4 self-start`}>Add a goal</button>
                    </>
                  )}
                  <div className="mt-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-5">
                    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                      <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={sessionsToday} /></p>
                      <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink)]">{t.sessionsToday(sessionsToday)}</p>
                    </div>
                    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                      <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={Math.round((groveToday / 60) * 10) / 10} decimals={1} suffix="h" /></p>
                      <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink)]">{t.focusedToday}</p>
                    </div>
                    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                      <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={focusStreakN} suffix={focusStreakN === 1 ? ' day' : ' days'} /></p>
                      <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink)]">{t.focusStreak}</p>
                    </div>
                    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                      <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={Math.round((focusWeekMin / 60) * 10) / 10} decimals={1} suffix="h" /></p>
                      <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink)]">{t.thisWeek}</p>
                    </div>
                    <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                      <p className="display mono text-[24px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={switchesToday} /></p>
                      <p className="mt-1.5 text-[11px] font-extrabold text-[var(--ink)]">{t.switchesToday}</p>
                    </div>
                  </div>
                </section>
                <section className="card p-5" aria-label="Focus this week">
                  <p className="eyebrow">Focus this week</p>
                  <h3 className="mt-1 text-[17px] font-semibold tracking-tight">When you sat down</h3>
                  <div className="mt-4 flex h-[140px] items-end gap-2">
                    {focusByDay.map(d => {
                      const max = Math.max(30, ...focusByDay.map(x => x.mins));
                      const h = Math.max(4, Math.round((d.mins / max) * 100));
                      const isToday = d.day === todayStart;
                      return (
                        <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                          <span className="mono text-[10px] font-bold text-[var(--ink3)]">{d.mins > 0 ? `${d.mins}m` : ''}</span>
                          <div className={`w-full rounded-t-[6px] transition-[height] duration-500 ${isToday ? 'bg-[var(--accent)]' : 'bg-[var(--green)]/60'}`} style={{ height: `${h}%` }} />
                          <span className={`text-[10px] font-bold ${isToday ? 'text-[var(--accent)]' : 'text-[var(--ink3)]'}`}>
                            {new Date(d.day).toLocaleDateString([], { weekday: 'narrow' })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
              <QuoteCard vibe={settings.quoteVibe} />
              <RecentSessions events={events} now={now} isDark={isDark} />
            </>
          )}

          {showForest && (
            <ForestTab events={events} now={now} islandName={settings.islandName}
              onRename={n => { updateSettings({ islandName: n }); if (n) showToast(`Island named \u201c${n}\u201d.`); }}
              streak={focusStreakN} onPlant={plantTree} onShop={() => setView('pip')} />
          )}

          {/* Live Date / Area / Energy filters */}
          {showAnalytics && (
            <div className="card pop p-3.5 sm:p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="shrink-0 mr-1 eyebrow">When</span>
                {RANGES.map(r => (
                  <Chip key={r} active={selectedDay === null && dateRange === r} onClick={() => { setDateRange(r); setSelectedDay(null); }}>{DATE_RANGE_LABELS[r].short}</Chip>
                ))}
                {selectedDay !== null && <Chip active onClick={() => setSelectedDay(null)}>{range.label} ✕</Chip>}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="shrink-0 mr-1 eyebrow">Area</span>
                <Chip active={domainFilter === 'All'} onClick={() => setDomainFilter('All')}>All</Chip>
                {DOMAINS.map(d => (
                  <Chip key={d} active={domainFilter === d} onClick={() => setDomainFilter(domainFilter === d ? 'All' : d)}>
                    <span className="h-2 w-2 rounded-full" style={{ background: domainColor(d, isDark) }} />{d}
                  </Chip>
                ))}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="shrink-0 mr-1 eyebrow">Energy</span>
                <Chip active={energyFilter === 'All'} onClick={() => setEnergyFilter('All')}>Any</Chip>
                {ENERGIES.map(en => (
                  <Chip key={en} active={energyFilter === en} onClick={() => setEnergyFilter(energyFilter === en ? 'All' : en)}><EnergyDots energy={en} />{en}</Chip>
                ))}
                {hourFilter !== null && <Chip active onClick={() => setHourFilter(null)}>Time block {hourLabel} ✕</Chip>}
                {activeTag !== null && <Chip active onClick={() => setActiveTag(null)}>#{activeTag} ✕</Chip>}
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="shrink-0 inline-flex items-center gap-1 px-2 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset filters
                  </button>
                )}
              </div>
            </div>
          )}

          {/* KPIs + Charts + Heatmap + Insights */}
          {showAnalytics && (
            <>
              <div className="flex justify-end -mb-2">
                <button type="button" onClick={() => setReportOpen(true)} className={ghostBtn}><BarChart3 className="w-4 h-4" /> Weekly report (PDF)</button>
              </div>
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-start" aria-label="Summary">
                <KpiCard label="Goals finished" hint={kpis.done ? 'in this range' : 'Your first finished goal shows up here.'} value={kpis.done} trend={kpis.doneT} onClick={() => goList('todo')} />
                <KpiCard label="Notes captured" hint={kpis.notes ? `${kpis.inbox} still waiting to be sorted` : 'Park a thought and it will be counted here.'} value={kpis.notes} trend={kpis.notesT} onClick={() => goList('inbox')} />
                <KpiCard label="Focus time" hint={kpis.focusHours ? 'in focus and body-double sessions' : 'Start a timer in focus mode to log time.'} value={kpis.focusHours} decimals={1} suffix="h" trend={kpis.focusT} onClick={() => goList('quick_wins')} />
                <KpiCard label="Needs a nudge" hint={kpis.waiting ? 'untouched for three days or waiting in your inbox' : 'Nothing is piling up.'} value={kpis.waiting} trend={{ up: kpis.waiting === 0, label: kpis.waiting ? 'waiting on you' : 'all clear', has: true }} onClick={() => goList('nudge')} />
              </section>

              <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 items-stretch">
                <div className="lg:col-span-2">
                  {hasActivity ? (
                    <MomentumChart data={series} periodLabel={range.label} />
                  ) : (
                    <EmptyChart kicker={range.label} title="Your chart starts with your first win" body="Finish a goal, capture a note or sit a focus timer, and this line draws itself from what you actually did.">
                      {raw.length === 0 && <button type="button" onClick={loadExample} className={emptyBtn}>Load an example week</button>}
                      <button type="button" onClick={focusCapture} className={emptyBtn}>Add a goal</button>
                    </EmptyChart>
                  )}
                </div>
                {listItems.length > 0 ? (
                  <DomainDonut items={listItems} activeDomain={domainFilter} onSelectDomain={setDomainFilter} activeEnergy={energyFilter} onSelectEnergy={setEnergyFilter} isDark={isDark} />
                ) : (
                  <EmptyChart kicker="Where it went" title="Nothing to measure yet" body="Add a few goals or notes and this shows how they spread across areas and energy levels." />
                )}
              </div>

              <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
                {hasRangeActivity ? (
                  <HourBars slots={hourly} selectedHour={hourFilter} onSelectHour={setHourFilter} />
                ) : (
                  <EmptyChart kicker="Time, made visible" title="No hours logged yet" body="Once you finish goals at different times of day, your best hours show up here." />
                )}
                <InsightsCard insights={insights} wins={totalWins} onGo={go => (go === 'triage' ? setTriageOpen(true) : goList('today'))} onReview={() => setReviewOpen(true)} />
              </div>

              <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
                <MatrixCard events={events} />
                <DistractionCard events={events} now={now} />
              </div>
              <YearWrappedCard events={events} now={now} />

              <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
                <section className="card p-5" aria-label="Energy curve">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="eyebrow !text-[var(--accent)]">{t.energyCurve}</p>
                        <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">{t.energyCurveSub}</p>
                      </div>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><Zap className="w-5 h-5" /></span>
                    </div>
                    {peak ? (
                      <p className="mt-3 rounded-[14px] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[13px] font-bold text-[var(--accent)]">
                        {t.bestWindow(peak.label)} — {Math.round(peak.mins / 60 * 10) / 10}h focused there. Guard it fiercely.
                      </p>
                    ) : (
                      <p className="mt-3 rounded-[14px] bg-[var(--surface2)] px-3.5 py-2.5 text-[13px] font-bold text-[var(--ink2)]">
                        Sit a few focus timers and your best hours will surface here.
                      </p>
                    )}
                    <div className="mt-4 flex h-[120px] items-end gap-1.5">
                      {energySlots.map(s => {
                        const max = Math.max(15, ...energySlots.map(x => x.mins));
                        const h = Math.max(3, Math.round((s.mins / max) * 100));
                        const isPeak = peak !== null && s.hour >= peak.hour && s.hour < peak.hour + 3;
                        return (
                          <div key={s.hour} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                            <div className={`w-full rounded-t-[4px] ${isPeak ? 'bg-[var(--accent)]' : 'bg-[var(--green)]/55'}`} style={{ height: `${h}%` }} />
                            <span className="mono text-[9px] font-bold text-[var(--ink3)]">{s.hour % 12 === 0 ? 12 : s.hour % 12}{s.hour < 12 ? 'a' : 'p'}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                  <section className="card p-5" aria-label="Best day">
                    <p className="eyebrow !text-[var(--accent)]">{t.bestDay}</p>
                    <p className="display mono mt-2 text-[28px] font-extrabold leading-none text-[var(--ink)]">{bestDay && bestDay.total > 0 ? bestDay.name : '—'}</p>
                    <p className="mt-2 text-[13px] font-bold leading-relaxed text-[var(--ink2)]">
                      {bestDay && bestDay.total > 0
                        ? `Your wins cluster on ${bestDay.name}s — ${bestDay.avg} per day on average over the last six weeks.`
                        : 'Finish wins on different days and your rhythm will show up here.'}
                    </p>
                    <div className="mt-4 space-y-1.5">
                      {weekDays.map(d => {
                        const max = Math.max(1, ...weekDays.map(x => x.avg));
                        const w = Math.max(4, Math.round((d.avg / max) * 100));
                        const isBest = bestDay !== undefined && d.day === bestDay.day && d.total > 0;
                        return (
                          <div key={d.day} className="flex items-center gap-2">
                            <span className={`w-9 shrink-0 text-[11px] font-bold ${isBest ? 'text-[var(--accent)]' : 'text-[var(--ink3)]'}`}>{d.name.slice(0, 3)}</span>
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--surface2)]">
                              <div className={`h-full rounded-full ${isBest ? 'bg-[var(--accent)]' : 'bg-[var(--green)]/60'}`} style={{ width: `${w}%` }} />
                            </div>
                            <span className="mono w-7 text-right text-[11px] font-bold text-[var(--ink2)]">{d.avg || ''}</span>
                          </div>
                        );
                      })}
                    </div>
                    {bodyDouble.days > 0 && (
                      <p className="mt-4 rounded-[14px] bg-[var(--blue-soft)] px-3.5 py-2.5 text-[12px] font-bold leading-relaxed text-[var(--blue)]">
                        With a body double you average {bodyDouble.onAvg} wins/day vs {bodyDouble.offAvg} alone — working together pays.
                      </p>
                    )}
                  </section>
              </div>

              <ActivityHeatmap grid={heatmapGrid} />
              <TimeLens items={raw} />
            </>
          )}

          {/* Me-time + Pip Level & Badges */}
          {showPip && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-[0.85fr_1.65fr] items-stretch">
              <MeTimeBreatheCard image={metimeImg} onBreathe={() => setBreatheOpen(true)} onReview={() => setReviewOpen(true)} />
              <BadgesAndLevelCard progress={progress} reviews={reviews} onReview={() => setReviewOpen(true)} />
            </div>
          )}

          {/* Pip's week story: recap, mood, custom rewards */}
          {showPip && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
              <section className="card p-5" aria-label="Week story">
                <p className="eyebrow !text-[var(--accent)]">{t.weekStory}</p>
                <div className="mt-3 flex items-center gap-4">
                  <img src={pipMood.id === 'asleep' ? sleepImg : wavingImg} alt="Pip" className="h-20 w-20 shrink-0 rounded-[16px] object-cover" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-snug text-[var(--ink)]">{pipMood.line}</p>
                    <p className="mono mt-1 text-[11px] font-bold text-[var(--ink3)]">{pipMood.id === 'asleep' ? 'Bedtime mode · 11 PM – 6 AM' : `Streak ${streak} · Level ${progress.level} · ${progress.rank}`}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                    <p className="display mono text-[22px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={winsThisWeek} /></p>
                    <p className="mt-1 text-[11px] font-extrabold text-[var(--ink)]">wins this week</p>
                  </div>
                  <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                    <p className="display mono text-[22px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={Math.round((focusMinThisWeek / 60) * 10) / 10} decimals={1} suffix="h" /></p>
                    <p className="mt-1 text-[11px] font-extrabold text-[var(--ink)]">of focus</p>
                  </div>
                  <div className="rounded-[14px] bg-[var(--surface2)] p-3">
                    <p className="display mono text-[22px] font-extrabold leading-none text-[var(--ink)]"><AnimatedNumber value={treeStats(events, now).trees} /></p>
                    <p className="mt-1 text-[11px] font-extrabold text-[var(--ink)]">trees planted</p>
                  </div>
                </div>
              </section>
              <section className="card p-5" aria-label="Custom rewards">
                <p className="eyebrow !text-[var(--accent)]">{t.customRewards}</p>
                <p className="mt-0.5 text-[13px] font-bold text-[var(--ink2)]">Spend 200 XP on something you actually want. You earned it.</p>
                {settings.customRewards.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {settings.customRewards.map(r => (
                      <li key={r.id} className="flex items-center gap-3 rounded-[14px] bg-[var(--surface2)] p-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--pink-soft,rgba(236,72,153,0.14))] text-[#EC4899]"><Gift className="w-4 h-4" /></span>
                        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-[var(--ink)]">{r.label}</span>
                        <span className="mono text-[11px] font-bold text-[var(--ink3)]">{r.cost} XP</span>
                        <button type="button" onClick={() => redeemCustom(r.id)} disabled={progress.xp < r.cost}
                          className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35">
                          Redeem
                        </button>
                        <button type="button" onClick={() => removeCustomReward(r.id)} aria-label="Remove reward" className="text-[var(--ink3)] hover:text-[var(--red)] cursor-pointer"><X className="w-4 h-4" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={e => { e.preventDefault(); addCustomReward(); }} className="mt-3 flex items-center gap-2">
                  <input value={rewardDraft} onChange={e => setRewardDraft(e.target.value)} maxLength={40} placeholder="e.g. One episode, guilt-free · 200 XP"
                    className="min-w-0 flex-1 rounded-full bg-[var(--surface2)] px-4 py-2.5 text-sm font-medium outline-none placeholder:font-bold placeholder:text-[var(--ink3)]" />
                  <button type="submit" disabled={!rewardDraft.trim()}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-[13px] font-semibold text-[var(--bg)] cursor-pointer transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-35">
                    <Plus className="w-3.5 h-3.5" /> {t.newReward}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* Pip evolution: propeller → jet → rocket */}
          {showPip && <EvolutionCard tiers={evolutionTiers} level={progress.level} />}

          {/* Share cards: streak + monthly recap PNGs */}
          {showPip && (
            <ShareCards events={events} now={now} streak={streak} best={best} level={progress.level}
              rank={progress.rank} name={settings.name}
              onDownload={what => showToast(what === 'streak' ? 'Streak card saved — go show it off!' : 'Recap card saved — go show it off!')} />
          )}

          {/* Gamification 2.0: weekly challenges, quest chains, Pip shop */}
          {showPip && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
              <WeeklyChallengeCard challenges={CHALLENGES} weekEvents={weekEvents} dailyGoal={settings.dailyGoal}
                claimedIds={claimedGame} onClaim={claimChallenge} weekLabel={activeWeekLabel} />
              <QuestCard chains={QUEST_CHAINS} allEvents={events} claimedIds={claimedGame} onClaim={claimQuest} />
            </div>
          )}
          {showPip && (
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 items-stretch">
              <GrovePassCard events={events} now={now} claimed={claimedGame} onClaim={claimPassTier} />
              <MysteryEggCard streak={focusStreakN} claimed={claimedGame.has(eggId)} onClaim={claimEgg} now={now} />
            </div>
          )}
          {showPip && (
            <PipShopCard items={SHOP_ITEMS} xp={progress.xp} ownedIds={ownedItems} equippedId={equippedItem} lockedIds={lockedShopItems}
              onBuy={buyItem} onEquip={equipItem} />
          )}

          {/* Repeating goals callout on Schedule view */}
          {view === 'schedule' && (
            <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[var(--blue-soft)] text-[var(--blue)] flex items-center justify-center"><Repeat className="w-5 h-5" /></span>
                <div>
                  <p className="text-sm font-semibold">Repeating goals</p>
                  <p className="text-xs font-bold text-[var(--ink2)]">Set Daily, Weekdays, or Weekly on any goal — completing it automatically schedules the next one.</p>
                </div>
              </div>
              <button type="button" onClick={() => { setView('all'); goList('repeating'); }} className={ghostBtn}>View repeating goals →</button>
            </div>
          )}

          {/* Sortable & filterable list */}
          {showList && (
            <TaskList
              items={listItems} tab={tab} onTab={setTab} query={query} onQuery={setQuery}
              activeTag={activeTag} onTag={setActiveTag}
              timeBudget={timeBudget} onTimeBudget={setTimeBudget} onStar={toggleStar} onStuck={item => setCoachFor(item)}
              onToggleComplete={toggleComplete} onConvert={id => convertNote(id)} onFocus={item => openFocus(item)}
              onDelete={deleteItem} onPlan={setPlan} onPatch={patchItem} onShrink={shrinkItem} onRemind={setReminder}
              inboxCount={inboxNotes.length} onTriage={() => setTriageOpen(true)} isDark={isDark}
            />
          )}

          {showGuide && (
            <GuidePage onStart={startTour} />
          )}
          </motion.div>

          {(installEvt || swWaiting) && settings.onboarded && !pwaDismissed && (
            <div className="fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-full bg-[var(--ink)] py-2.5 pl-5 pr-2.5 text-white shadow-xl">
              <span className="text-xs font-semibold">{swWaiting ? 'A fresh version of flow is ready.' : 'Install flow as an app \u2014 it works offline.'}</span>
              <button type="button"
                onClick={() => {
                  if (swWaiting) navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' });
                  else { void installEvt?.prompt(); setInstallEvt(null); }
                }}
                className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90">
                {swWaiting ? 'Reload' : 'Install'}
              </button>
              <button type="button" aria-label="Dismiss" onClick={() => setPwaDismissed(true)}
                className="grid h-6 w-6 place-items-center rounded-full bg-white/15 cursor-pointer hover:bg-white/25">{'\u00d7'}</button>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 pb-4 text-xs font-bold text-[var(--ink3)]">
            <span><b className="text-[var(--ink2)]">flow.</b> — free forever, built for ADHD brains. Shortcuts: ⌘K · N new · / search · F focus · B breathe · D dump sprint · S spin · W body double · T theme · 1–4 range · press <b>?</b> for all</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono">Saved on this device · {raw.length} items · {events.length} events · {health.length} health days</span>
              <label className={`${ghostBtn} cursor-pointer`}>Import backup
                <input type="file" accept="application/json,.json" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.currentTarget.value = ''; }} />
              </label>
              <button type="button" onClick={exportBackup} className={ghostBtn}>Export backup</button>
              <button type="button" onClick={() => startTour()} className={ghostBtn}><BookOpen className="w-4 h-4" /> Take the tour</button>
              <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Open settings" className={ghostBtn}><Settings className="w-4 h-4" /> Settings</button>
            </div>
          </footer>
        </main>
        )}
        <AnimatePresence>{introActive && <Intro key="intro" quiet={settings.reduceMotion} onDone={finishIntro} />}</AnimatePresence>

        {/* Floating dopamine XP/win rewards */}
        <FloatingRewards rewards={rewards} />

        {/* Built-in relaxing music player */}
        <MusicDock
          open={musicOpen} onToggle={() => setMusicOpen(o => !o)} mood={moodMusic} showTrigger={view !== 'health' && !showGuide}
          onMood={id => { setMoodMusic(id); if (id === 'off') relax.stop(); else relax.play(id, 0.5); }}
          onVolume={v => relax.setVolume(v)}
        />

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 14, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 10, x: '-50%', transition: EXIT }}
              transition={SPRING}
              className="fixed bottom-5 left-1/2 z-[60] flex items-center gap-2.5 rounded-full bg-[var(--ink)] text-[var(--bg)] pl-4 pr-5 py-3 max-w-[92vw] shadow-[var(--shadow-float)]"
            >
              <span className="w-6 h-6 shrink-0 rounded-full bg-[var(--accent)] flex items-center justify-center"><Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} /></span>
              <span className="text-sm font-medium truncate">{toast.msg}</span>
              {toast.undo && (
                <button type="button" onClick={toast.undo} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold cursor-pointer hover:bg-white/25">
                  <RotateCcw className="w-3.5 h-3.5" /> Undo
                </button>
              )}
              <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modals & Drawers */}
        <AnimatePresence>
          {focusOpen && nextUp && (
            <FocusModal
              key={nextUp.id} item={nextUp} hasNext={hasNext} sound={settings.sound} breaks={settings.focusBreaks} bells={settings.focusBells} presetMins={focusPreset ?? undefined} sessionsToday={sessionsToday} onBreak={() => setBreatheOpen(true)}
              onClose={() => setFocusOpen(false)} onComplete={toggleComplete} onNext={cycleNext}
              onSession={logSession} onToggleStep={toggleStep} onShrink={shrinkItem} onDistraction={logDistraction}
              onPark={title => { addItem({ title, type: 'note', domain: 'Quick Capture', energy: 'Low Spoon', timeEstimateMin: 2, plan: 'someday' }); }}
            />
          )}
        </AnimatePresence>


        <AnimatePresence>
          {triageOpen && (
            <TriageModal
              notes={inboxNotes} onConvert={(id, p) => convertNote(id, p)} onFile={fileNote} onDelete={deleteItem}
              onRename={(id, title) => patchItem(id, { title })} onClose={() => setTriageOpen(false)}
            />
          )}
        </AnimatePresence>

        <BreatheModal
          open={breatheOpen} sound={settings.sound} onClose={() => setBreatheOpen(false)}
          onComplete={() => { log({ type: 'breathe' }); popReward('+12 XP · Calm reset', '#2BB673'); showToast('Nice breather! Saved to your self-care log.'); }}
        />

        <WeeklyReviewModal
          open={reviewOpen} winsThisWeek={winsThisWeek} focusMinThisWeek={focusMinThisWeek} streak={streak}
          looseEnds={looseEnds} sound={settings.sound} onPlan={setPlan} onDelete={deleteItem}
          onSaveReview={saveReview} onClose={() => setReviewOpen(false)}
        />

        <CommandPalette
          open={cmdOpen} items={items} isDark={isDark} restToday={restToday} inboxCount={inboxNotes.length}
          onClose={() => setCmdOpen(false)} onFocusItem={item => openFocus(item)} onNewGoal={focusCapture}
          onTriage={() => setTriageOpen(true)} onBreathe={() => setBreatheOpen(true)} onReview={() => setReviewOpen(true)}
          onToggleRest={toggleRestDay} onToggleDark={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
          onSettings={() => setSettingsOpen(true)}
          extra={[
            { id: 'bd', label: 'Body double with Pip', hint: 'W', run: () => openBooster('bodydouble') },
            { id: 'ds', label: 'Brain-dump sprint (60s)', hint: 'D', run: () => openBooster('dump') },
            { id: 'sp', label: 'Spin the wheel: pick for me', hint: 'S', run: () => openBooster('shuffle') },
            { id: 'dm', label: 'Open the dopamine menu', hint: 'Reward', run: () => openBooster('dopamine') },
            { id: 'tr', label: 'Switch gears (3-step transition)', hint: 'Calm', run: () => openBooster('transition') },
            { id: 'fz', label: `Streak freeze (${tokens.available} ready)`, hint: 'Safe', run: () => openBooster('freeze') },
            { id: 'tour', label: 'Take the guided tour', hint: 'Guide', run: () => startTour() },
            { id: 'wind', label: 'Plan tomorrow’s three (wind down)', hint: 'Evening', run: openWindDown },
            { id: 'ics', label: `Export ${upcoming} upcoming goal${upcoming === 1 ? '' : 's'} to calendar (.ics)`, hint: 'Calendar', run: exportIcs },
            { id: 'ai', label: 'Open Pip AI (plan my day, break down a task)', hint: 'Pip AI', run: () => setAiOpen(true) },
            { id: 'rp', label: 'Weekly report (save as PDF)', hint: 'Report', run: () => setReportOpen(true) },
            { id: 'budget', label: 'Show goals that fit in 15 minutes', hint: 'Now', run: () => { setTimeBudget(15); goList('todo'); } },
            { id: 'two', label: 'Just 2 minutes — micro focus start', hint: '2m', run: () => openFocus(nextUp, 2) },
            { id: 'routine', label: 'Add the Morning Launch ritual (3 pieces)', hint: 'Ritual', run: () => applyRoutine(ROUTINES[0]) },
            { id: 'keys', label: 'Keyboard shortcuts', hint: '?', run: () => setShortcutsOpen(true) },
          ]}
        />

        <BodyDoubleModal open={booster === 'bodydouble'} item={nextUp} sound={settings.sound} onClose={() => setBooster(null)} onSession={bodyDoubleSession} onComplete={toggleComplete} />
        <DumpSprintModal open={booster === 'dump'} onClose={() => setBooster(null)}
          onAdd={t => { addItem({ title: t, type: 'note', domain: 'Quick Capture', energy: 'Low Spoon', timeEstimateMin: 2, plan: 'someday' }); }}
          onFinish={finishDumpSprint} />
        <ShuffleModal open={booster === 'shuffle'} pool={openTodos} onClose={() => setBooster(null)} onPick={pickFromWheel} />
        <DopamineMenuModal open={booster === 'dopamine'} winsToday={winsToday} onClose={() => setBooster(null)} onClaim={claimDopamine} />
        <TransitionModal open={booster === 'transition'} from={transitionFrom} to={nextUp} onClose={() => setBooster(null)} onDone={finishTransition} />
        <FreezeModal open={booster === 'freeze'} tokens={tokens} streak={streak} usedToday={frozenToday} onClose={() => setBooster(null)} onUse={useFreeze} />
        <LevelUpOverlay level={levelUp} rank={progress.rank} onClose={() => setLevelUp(null)} />
        <PipAI open={aiOpen} onClose={() => setAiOpen(false)}
          apiKey={settings.mistralApiKey} model={settings.mistralModel}
          onSaveKey={k => updateSettings({ mistralApiKey: k })} onSaveModel={m => updateSettings({ mistralModel: m })}
          ctx={aiContext} todos={[...todayOpen, ...openTodos.filter(t => !todayOpen.some(x => x.id === t.id))].slice(0, 10)}
          stuckItem={nextUp ? { id: nextUp.id, title: nextUp.title, timeEstimateMin: nextUp.timeEstimateMin, energy: nextUp.energy } : null}
          wakingHour={new Date().getHours() >= 8 && new Date().getHours() < 22 ? new Date().getHours() : 9}
          onApplyPlan={applyAiPlan} onAddSteps={addAiSteps} />
        <AnimatePresence>
          {reportOpen && reportData && <WeeklyReport key="report" data={reportData} onClose={() => setReportOpen(false)} />}
        </AnimatePresence>
        {coachFor && (
          <CoachModal key={coachFor.id} item={coachFor} onClose={() => setCoachFor(null)}
            onShrink={shrinkItem} onAddStep={addFirstStep} onPairSound={pairSound} onFocus={item => openFocus(item)}
            onRemind={(id, m) => setReminder(id, m)} onSomeday={id => { setPlan(id, 'someday'); showToast('Moved to someday. No guilt attached.'); }} onDelete={deleteItem} />
        )}
        <WindDownModal open={windDownOpen} isDark={isDark} openTodos={openTodos} lateScreens={savedHealth.lateScreensMin ?? 0}
          onClose={() => setWindDownOpen(false)} onPick={planTomorrow} onLogScreens={logScreens}
          onRelax={() => { setWindDownOpen(false); setMoodMusic('sleep'); relax.play('sleep', 0.5); setMusicOpen(true); }} />
        {tourOpen && (
          <Tour stepIndex={tourStep} onStep={setTourStep} onClose={closeTour} quiet={settings.reduceMotion}
            focusLabel={nextUp ? 'Try focus' : 'Add a goal'}
            onTryFocus={() => {
              returnToGuide.current = false;
              setTourOpen(false);
              if (nextUp) openFocus(nextUp); else focusCapture();
            }} />
        )}
        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        <AnimatePresence>
          {journalAsk !== null && (
            <MilestoneJournalModal days={journalAsk} onClose={() => setJournalAsk(null)}
              onSave={text => addItem({ title: text, type: 'note', domain: 'Quick Capture', energy: 'Low Spoon', timeEstimateMin: 2, plan: 'someday', tags: ['milestone'] })} />
          )}
        </AnimatePresence>
        <PipFlyby trigger={flyby} />

        <SettingsDrawer
          open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} onUpdate={updateSettings} stats={stats}
          onExport={exportBackup} onImport={importBackup} onRemoveExample={removeExample} onWipe={wipe}
          onExportIcs={exportIcs} upcomingCount={upcoming}
          onExportCsv={exportCsv} doctor={doctor} onFixData={fixDoctor} backupLog={backupLog}
          buddy={{ name: settings.name, streak: focusStreakN, trees: Math.floor(treeStats(events, now).minutes / TREE_MINUTES) }}
        />

        <Sheet open={pwSheet !== null} onClose={() => { setPwSheet(null); setPendingEnc(null); }} label="Backup password">
          <div className="p-6">
            <p className="eyebrow !text-[var(--accent)]">Encrypted backup</p>
            <h3 className="display mt-1 text-[19px] font-semibold tracking-tight">
              {pwSheet === 'export' ? 'Lock your backup with a password' : 'This backup is password-locked'}
            </h3>
            <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[var(--ink2)]">
              {pwSheet === 'export'
                ? 'Everything is encrypted with AES-256 before it leaves this device. Without the password the file cannot be read or edited — so progress in it cannot be faked. There is no password recovery.'
                : 'Enter the password this backup was exported with. A wrong password keeps it locked.'}
            </p>
            <form onSubmit={e => { e.preventDefault(); void confirmPw(); }} className="mt-4">
              <div className="flex items-center gap-2 rounded-[14px] bg-[var(--surface2)] px-3.5 ring-1 ring-[var(--line)] focus-within:ring-[var(--accent)]">
                <Lock className="h-4 w-4 shrink-0 text-[var(--ink3)]" />
                <input
                  type="password" value={pwValue} onChange={e => setPwValue(e.target.value)}
                  placeholder={pwSheet === 'export' ? 'Choose a password (min 4 characters)' : 'Backup password'}
                  autoFocus className="w-full bg-transparent py-3 text-[14px] font-semibold text-[var(--ink)] outline-none placeholder:font-medium placeholder:text-[var(--ink3)]"
                />
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button type="button" onClick={() => { setPwSheet(null); setPendingEnc(null); }}
                  className="rounded-full px-4 py-2 text-[13px] font-semibold text-[var(--ink2)] cursor-pointer transition-colors hover:text-[var(--ink)]">Cancel</button>
                <button type="submit" disabled={pwValue.length < 4}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                  <Lock className="h-3.5 w-3.5" /> {pwSheet === 'export' ? 'Download encrypted backup' : 'Unlock & import'}
                </button>
              </div>
            </form>
          </div>
        </Sheet>
      </div>
    </MotionConfig>
  );
}

function FindingCard({ label, title, body }: { label: string; title: string; body: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-1.5 text-[16px] leading-snug text-[var(--ink)]">{title}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink2)]">{body}</p>
    </motion.div>
  );
}

function MusicDock({ open, onToggle, mood, onMood, onVolume, showTrigger }: {
  open: boolean; onToggle: () => void; mood: string; onMood: (id: MoodId) => void; onVolume: (v: number) => void; showTrigger: boolean;
}) {
  const [vol, setVol] = useState(0.5);
  const [cat, setCat] = useState<MoodCategory>('focus');
  const [timerMin, setTimerMin] = useState<0 | 10 | 30 | 60>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = MOOD_LIST.find(m => m.id === mood);
  const list = MOOD_LIST.filter(m => m.category === cat);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  const setTimer = (m: 0 | 10 | 30 | 60) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTimerMin(m);
    if (m === 0) return;
    timerRef.current = setTimeout(() => { relax.stop(); onMood('off'); setTimerMin(0); }, m * 60 * 1000);
  };

  return (
    <>
      {showTrigger && (
      <button type="button" data-tour="relax" onClick={onToggle} aria-expanded={open} aria-label={open ? 'Close music' : 'Play relaxing music'}
        className="fixed right-4 bottom-5 sm:right-6 sm:bottom-6 z-40 inline-flex h-12 items-center gap-2.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] pl-3 pr-4 text-[var(--ink)] cursor-pointer transition-colors hover:border-[var(--ink3)] shadow-[var(--shadow-float)]">
        {active ? <Equalizer /> : <Music className="h-4 w-4 text-[var(--ink2)]" />}
        <span className="text-[13px] font-medium">{active ? active.name : 'Relax'}</span>
      </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98, transition: EXIT }} transition={SPRING}
            className="fixed right-4 bottom-20 sm:right-6 sm:bottom-[84px] z-40 w-[min(92vw,380px)] rounded-[20px] sheet p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">Relax</p>
                <p className="mt-1 text-[18px] leading-tight">{active ? active.name : 'Nothing playing'}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-[var(--ink3)]">{active ? active.sub : 'Generated live. No files, never the same twice.'}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {active && (
                  <button type="button" onClick={() => onMood('off')} className="rounded-full border border-[var(--line-strong)] px-3 py-1.5 text-[12px] font-medium text-[var(--ink2)] cursor-pointer transition-colors hover:border-[var(--ink3)]">Stop</button>
                )}
                {!showTrigger && <button type="button" onClick={onToggle} aria-label="Dismiss music panel" className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[var(--ink2)] hover:bg-[var(--surface2)]"><X size={15} /></button>}
              </div>
            </div>

            <div className="mt-4"><Seg options={MOOD_CATEGORIES.map(c => ({ value: c.id, label: c.label }))} value={cat} onChange={setCat} ariaLabel="Music category" /></div>
            <AnimatePresence mode="wait">
              <motion.div key={cat} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="relative mt-3 h-24 overflow-hidden rounded-[14px] bg-[var(--sky-soft)]">
                <img src={cat === 'focus' ? focusImg : cat === 'calm' ? calmImg : sleepImg} alt="" className="h-full w-full object-cover" style={{ objectPosition: cat === 'focus' ? 'center 46%' : 'center 50%' }} />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(20,21,22,0.6)] to-transparent px-3 pb-2 pt-7 text-[12px] font-medium text-white">
                  {cat === 'focus' ? 'Music to work beside' : cat === 'calm' ? 'Slow the day down' : 'Drift off gently'}
                </div>
              </motion.div>
            </AnimatePresence>

            <ul className="mt-3 divide-y divide-[var(--line)]">
              {list.map(m => {
                const on = mood === m.id;
                return (
                  <li key={m.id}>
                    <button type="button" data-mood={m.id} aria-pressed={on} onClick={() => onMood(on ? 'off' : m.id)}
                      className="flex w-full items-center gap-3 py-2.5 text-left cursor-pointer">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${on ? 'border-[var(--accent)] bg-[var(--accent)] text-white' : 'border-[var(--line-strong)] text-[var(--ink3)]'}`}>
                        {on ? <Equalizer small /> : <Play className="h-3.5 w-3.5 fill-current" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[14px] ${on ? 'font-semibold text-[var(--ink)]' : 'font-medium text-[var(--ink)]'}`}>{m.name}</span>
                        <span className="block truncate text-[12px] text-[var(--ink3)]">{m.sub}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[var(--ink3)]">Sleep timer</span>
                {([0, 10, 30, 60] as const).map(m => (
                  <button key={m} type="button" onClick={() => setTimer(m)} aria-pressed={timerMin === m}
                    className={`h-7 rounded-full px-2.5 text-[12px] cursor-pointer transition-colors ${timerMin === m ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--ink2)] hover:bg-[var(--surface2)]'}`}>
                    {m === 0 ? 'Off' : `${m}m`}
                  </button>
                ))}
              </div>
            </div>
            {active && (
              <div className="mt-3 flex items-center gap-2">
                <input type="range" min={0} max={1} step={0.05} value={vol} aria-label="Music volume"
                  onChange={e => { const v = Number(e.target.value); setVol(v); onVolume(v); }} className="flex-1 cursor-pointer" />
                <span className="mono w-8 text-right text-[12px] text-[var(--ink3)]">{Math.round(vol * 100)}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Equalizer({ small = false }: { small?: boolean }) {
  return (
    <span className={`flex items-end gap-[3px] ${small ? 'h-3 w-4' : 'h-4 w-5'}`} aria-hidden>
      {[0, 1, 2, 3].map(i => (
        <motion.span key={i} className="w-[3px] rounded-full bg-[var(--accent)]" animate={{ height: ['30%', '100%', '50%', '85%', '30%'] }} transition={{ duration: 1.1 + i * 0.17, repeat: Infinity, ease: 'easeInOut' }} />
      ))}
    </span>
  );
}

export default App;
