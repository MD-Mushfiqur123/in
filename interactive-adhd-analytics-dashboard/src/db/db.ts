// The local database. IndexedDB (v2) is the primary store; a JSON mirror in browser storage
// is kept as a fallback for browsers where IndexedDB is blocked. State is also held in
// memory so the interface never waits on disk.
import {
  ActivityEvent, Anchor, DEFAULT_SETTINGS, DOMAINS, ENERGIES, EVENT_TYPES, HEALTH_LIMITS, REPEATS, STATUSES,
  DomainSegment, EnergyLevel, EventType, HealthEnergy, HealthLog, ItemStatus, RepeatFreq, SanctuaryItem, Settings, Step, WeeklyReview,
} from '../data/adhdData';
import { AI_PROVIDER_IDS, AI_PROVIDERS, type AiProviderId } from '../lib/ai';

function pickModel(provider: AiProviderId, stored: unknown): string {
  const p = AI_PROVIDERS.find(x => x.id === provider);
  const value = typeof stored === 'string' ? stored : '';
  if (value.length > 1 && p && (p.models.length === 0 || p.models.some(m => m.value === value))) return value.slice(0, 80);
  return p?.models[0]?.value ?? '';
}

export interface GameRow { id: string; claimedAt: number }

export interface Snapshot {
  items: SanctuaryItem[];
  events: ActivityEvent[];
  anchors: Anchor[];
  reviews: WeeklyReview[];
  health: HealthLog[];
  game: GameRow[];
  settings: Settings;
}

type StoreName = 'items' | 'events' | 'anchors' | 'reviews' | 'health' | 'game' | 'settings';
interface Row { id: string }

const STORES: StoreName[] = ['items', 'events', 'anchors', 'reviews', 'health', 'game', 'settings'];
const DB_NAME = 'flow-local-db';
const DB_VERSION = 4;
export const MIRROR_KEY = 'flow-local-db-mirror-v1';

export const uid = (): string => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch { /* fall through */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/* ---------- validators: nothing reaches the interface unchecked ---------- */
export function cleanStep(input: unknown): Step | null {
  const o = obj(input);
  const text = String(o.text ?? '').trim();
  if (!text) return null;
  return { id: String(o.id ?? uid()), text: text.slice(0, 160), done: !!o.done };
}

export function cleanItem(input: unknown): SanctuaryItem | null {
  const o = obj(input);
  if (typeof o.title !== 'string' || !o.title.trim()) return null;
  const createdAt = num(o.createdAt, Date.now());
  const status: ItemStatus = STATUSES.includes(o.status as ItemStatus) ? (o.status as ItemStatus) : 'Queued';
  const repeat: RepeatFreq = REPEATS.includes(o.repeat as RepeatFreq) ? (o.repeat as RepeatFreq) : 'none';
  const tags = Array.isArray(o.tags)
    ? [...new Set(o.tags.map(t => String(t ?? '').trim().toLowerCase().replace(/^#/, '').slice(0, 24)).filter(Boolean))].slice(0, 6)
    : [];
  const scheduledHour =
    typeof o.scheduledHour === 'number' && Number.isFinite(o.scheduledHour) && o.scheduledHour >= 0 && o.scheduledHour <= 23
      ? Math.round(o.scheduledHour)
      : null;
  const reminderAt = typeof o.reminderAt === 'number' && Number.isFinite(o.reminderAt) ? o.reminderAt : null;

  return {
    id: String(o.id ?? uid()),
    title: o.title.trim().slice(0, 160),
    snippet: String(o.snippet ?? '').slice(0, 600),
    type: o.type === 'note' ? 'note' : 'todo',
    domain: DOMAINS.includes(o.domain as DomainSegment) ? (o.domain as DomainSegment) : 'Quick Capture',
    energy: ENERGIES.includes(o.energy as EnergyLevel) ? (o.energy as EnergyLevel) : 'Low Spoon',
    timeEstimateMin: Math.min(480, Math.max(1, Math.round(num(o.timeEstimateMin, 10)))),
    focusMinutesLogged: Math.max(0, num(o.focusMinutesLogged, 0)),
    status,
    createdAt,
    updatedAt: num(o.updatedAt, createdAt),
    completedAt: status === 'Completed' ? num(o.completedAt, createdAt) : null,
    dueAt: typeof o.dueAt === 'number' && Number.isFinite(o.dueAt) ? o.dueAt : null,
    steps: Array.isArray(o.steps) ? o.steps.map(cleanStep).filter((s): s is Step => s !== null) : [],
    repeat: repeat === 'none' ? undefined : repeat,
    tags: tags.length ? tags : undefined,
    scheduledHour,
    reminderAt,
    starred: o.starred === true ? true : undefined,
    source: o.source === 'example' ? 'example' : undefined,
  };
}

export function cleanEvent(input: unknown): ActivityEvent | null {
  const o = obj(input);
  if (!EVENT_TYPES.includes(o.type as EventType)) return null;
  const at = num(o.at, NaN);
  if (!Number.isFinite(at)) return null;
  const ev: ActivityEvent = { id: String(o.id ?? uid()), type: o.type as EventType, at };
  if (typeof o.itemId === 'string') ev.itemId = o.itemId;
  if (typeof o.ref === 'string') ev.ref = o.ref;
  if (typeof o.value === 'number') ev.value = o.value;
  if (DOMAINS.includes(o.domain as DomainSegment)) ev.domain = o.domain as DomainSegment;
  if (ENERGIES.includes(o.energy as EnergyLevel)) ev.energy = o.energy as EnergyLevel;
  if (o.itemType === 'todo' || o.itemType === 'note') ev.itemType = o.itemType;
  if (o.source === 'example') ev.source = 'example';
  return ev;
}

export function cleanAnchor(input: unknown): Anchor | null {
  const o = obj(input);
  const title = String(o.title ?? '').trim();
  if (!title) return null;
  const targetPerWeek = Math.min(7, Math.max(1, Math.round(num(o.targetPerWeek, 7))));
  return {
    id: String(o.id ?? uid()),
    title: title.slice(0, 80),
    color: /^#[0-9a-f]{6}$/i.test(String(o.color)) ? String(o.color) : '#FF9A4D',
    createdAt: num(o.createdAt, Date.now()),
    source: o.source === 'example' ? 'example' : undefined,
    remindAt: typeof o.remindAt === 'string' && /^\d{2}:\d{2}$/.test(o.remindAt) ? o.remindAt : null,
    targetPerWeek: targetPerWeek === 7 ? undefined : targetPerWeek,
    archived: o.archived === true ? true : undefined,
  };
}

export function cleanGameRow(input: unknown): GameRow | null {
  const o = obj(input);
  const id = String(o.id ?? '').trim();
  if (!id) return null;
  const claimedAt = num(o.claimedAt, NaN);
  return { id: id.slice(0, 160), claimedAt: Number.isFinite(claimedAt) ? claimedAt : Date.now() };
}

export function cleanReview(input: unknown): WeeklyReview | null {
  const o = obj(input);
  const createdAt = num(o.createdAt, NaN);
  if (!Number.isFinite(createdAt)) return null;
  return {
    id: String(o.id ?? uid()),
    weekStart: num(o.weekStart, createdAt),
    createdAt,
    wentWell: String(o.wentWell ?? '').slice(0, 800),
    drained: String(o.drained ?? '').slice(0, 800),
    nextFocus: String(o.nextFocus ?? '').slice(0, 400),
    winsCount: Math.max(0, Math.round(num(o.winsCount, 0))),
    focusMinutes: Math.max(0, Math.round(num(o.focusMinutes, 0))),
  };
}

export function cleanHealth(input: unknown): HealthLog | null {
  const o = obj(input);
  const day = num(o.day, NaN);
  if (!Number.isFinite(day)) return null;
  const reading = (key: keyof typeof HEALTH_LIMITS, units = 1) => {
    const value = num(o[key], NaN);
    return Number.isFinite(value)
      ? Math.min(HEALTH_LIMITS[key], Math.max(0, Math.round(value * units) / units))
      : null;
  };
  const energy = num(o.energy, NaN);
  return {
    id: String(o.id ?? uid()),
    day: Math.floor(day),
    updatedAt: num(o.updatedAt, day),
    water: reading('water'),
    sleepHours: reading('sleepHours', 2),
    moveMin: reading('moveMin'),
    medsTaken: typeof o.medsTaken === 'boolean' ? o.medsTaken : null,
    energy: Number.isFinite(energy) ? Math.min(5, Math.max(1, Math.round(energy))) as HealthEnergy : null,
    outsideMin: reading('outsideMin'),
    lateScreensMin: reading('lateScreensMin'),
  };
}

export function cleanSettings(input: unknown): Settings {
  const o = obj(input);
  return {
    id: 'app',
    name: String(o.name ?? '').slice(0, 30),
    onboarded: !!o.onboarded,
    dailyGoal: Math.min(20, Math.max(1, Math.round(num(o.dailyGoal, 3)))),
    theme: o.theme === 'dark' || o.theme === 'system' ? o.theme : 'light',
    sound: o.sound !== false,
    reduceMotion: !!o.reduceMotion,
    intro: o.intro !== false,
    focusBreaks: o.focusBreaks !== false,
    welcomeBackDay: typeof o.welcomeBackDay === 'number' && Number.isFinite(o.welcomeBackDay) ? o.welcomeBackDay : null,
    aiProvider: (AI_PROVIDER_IDS as string[]).includes(String(o.aiProvider)) ? o.aiProvider as AiProviderId : 'mistral',
    aiKeys: {
      mistral: String((o.aiKeys as Record<string, unknown> | undefined)?.mistral ?? o.mistralApiKey ?? '').slice(0, 200),
      groq: String((o.aiKeys as Record<string, unknown> | undefined)?.groq ?? '').slice(0, 200),
      gemini: String((o.aiKeys as Record<string, unknown> | undefined)?.gemini ?? '').slice(0, 200),
      openrouter: String((o.aiKeys as Record<string, unknown> | undefined)?.openrouter ?? '').slice(0, 200),
    },
    aiModels: {
      mistral: pickModel('mistral', (o.aiModels as Record<string, unknown> | undefined)?.mistral ?? o.mistralModel),
      groq: pickModel('groq', (o.aiModels as Record<string, unknown> | undefined)?.groq),
      gemini: pickModel('gemini', (o.aiModels as Record<string, unknown> | undefined)?.gemini),
      openrouter: String((o.aiModels as Record<string, unknown> | undefined)?.openrouter ?? '').length > 1
        ? String((o.aiModels as Record<string, unknown>).openrouter).slice(0, 80) : '',
    },
    lang: o.lang === 'ru' || o.lang === 'bn' ? o.lang : 'en',
    focusBells: o.focusBells !== false,
    firstDay: typeof o.firstDay === 'number' && Number.isFinite(o.firstDay) ? o.firstDay : null,
    quoteVibe: o.quoteVibe === 'grit' || o.quoteVibe === 'calm' || o.quoteVibe === 'spark' || o.quoteVibe === 'truth' ? o.quoteVibe : 'all',
    customRewards: Array.isArray(o.customRewards)
      ? o.customRewards
          .filter((r: unknown): r is { id: string; label: string; cost: number } =>
            !!r && typeof r === 'object' && typeof (r as { id?: unknown }).id === 'string' && typeof (r as { label?: unknown }).label === 'string')
          .map((r: { id: string; label: string; cost: number }) => ({ id: r.id, label: String(r.label).slice(0, 40), cost: Math.min(100_000, Math.max(1, Math.round(num(r.cost, 200)))) }))
          .slice(0, 12)
      : [],
  };
}

/* ---------- engine ---------- */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

function hasIDB(): boolean {
  try { return typeof indexedDB !== 'undefined'; } catch { return false; }
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const database = req.result;
        for (const s of STORES) if (!database.objectStoreNames.contains(s)) database.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Could not open the local database'));
      req.onblocked = () => reject(new Error('The local database is blocked by another tab'));
    } catch (e) { reject(e); }
  });
}

const txDone = (tx: IDBTransaction): Promise<void> => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error ?? new Error('write failed'));
  tx.onabort = () => reject(tx.error ?? new Error('write aborted'));
});

const emptySnapshot = (): Snapshot => ({ items: [], events: [], anchors: [], reviews: [], health: [], game: [], settings: { ...DEFAULT_SETTINGS } });

export class FlowDB {
  private db: IDBDatabase | null = null;
  private snap: Snapshot = emptySnapshot();
  private mirrorTimer: ReturnType<typeof setTimeout> | null = null;
  backend: 'indexeddb' | 'localstorage' | 'memory' = 'memory';
  lastError: string | null = null;

  get snapshot(): Snapshot { return this.snap; }

  async load(): Promise<Snapshot> {
    if (hasIDB()) {
      try {
        const db = await withTimeout(openIDB(), 4000);
        this.db = db;
        db.onversionchange = () => { this.db = null; try { db.close(); } catch { /* ignore */ } };
        const readAll = (store: StoreName) => new Promise<Row[]>((resolve, reject) => {
          try {
            if (!db.objectStoreNames.contains(store)) { resolve([]); return; }
            const tx = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).getAll();
            req.onsuccess = () => resolve((req.result as Row[]) ?? []);
            req.onerror = () => reject(req.error ?? new Error('Could not read saved data'));
          } catch (e) { reject(e); }
        });
        const [items, events, anchors, reviews, health, game, settings] = await withTimeout(Promise.all(STORES.map(readAll)), 4000);
        const mirror = this.readMirror();
        const isEmpty = !items.length && !events.length && !anchors.length && !reviews.length && !health.length && !settings.length;
        if (isEmpty && mirror) {
          this.snap = mirror;
          await this.syncAll();
        } else {
          this.snap = this.clean({
            items: items as unknown[],
            events: events as unknown[],
            anchors: anchors as unknown[],
            reviews: reviews as unknown[],
            health: health as unknown[],
            game: game as unknown[],
            settings: { ...DEFAULT_SETTINGS, ...obj((settings as Row[])[0]) },
          });
        }
        this.backend = 'indexeddb';
        this.flush();
        return this.snap;
      } catch (e) {
        this.lastError = e instanceof Error ? e.message : String(e);
        this.db = null;
      }
    }
    const mirror = this.readMirror();
    this.snap = mirror ?? emptySnapshot();
    this.backend = mirror ? 'localstorage' : 'memory';
    return this.snap;
  }

  private clean(s: { items: unknown[]; events: unknown[]; anchors: unknown[]; reviews?: unknown[]; health?: unknown[]; game?: unknown[]; settings: unknown }): Snapshot {
    return {
      items: s.items.map(cleanItem).filter((i): i is SanctuaryItem => i !== null),
      events: s.events.map(cleanEvent).filter((e): e is ActivityEvent => e !== null).sort((a, b) => a.at - b.at),
      anchors: s.anchors.map(cleanAnchor).filter((a): a is Anchor => a !== null),
      reviews: (s.reviews ?? []).map(cleanReview).filter((r): r is WeeklyReview => r !== null).sort((a, b) => b.createdAt - a.createdAt),
      health: (s.health ?? []).map(cleanHealth).filter((h): h is HealthLog => h !== null).sort((a, b) => b.day - a.day),
      game: (s.game ?? []).map(cleanGameRow).filter((g): g is GameRow => g !== null),
      settings: cleanSettings(s.settings),
    };
  }

  private readMirror(): Snapshot | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(MIRROR_KEY);
      if (!raw) return null;
      const data = obj(JSON.parse(raw));
      if (!Array.isArray(data.items)) return null;
      return this.clean({
        items: data.items as unknown[],
        events: Array.isArray(data.events) ? data.events : [],
        anchors: Array.isArray(data.anchors) ? data.anchors : [],
        reviews: Array.isArray(data.reviews) ? data.reviews : [],
        health: Array.isArray(data.health) ? data.health : [],
        game: Array.isArray(data.game) ? data.game : [],
        settings: obj(data.settings),
      });
    } catch { return null; }
  }

  private writeMirror(): void {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(MIRROR_KEY, JSON.stringify(this.snap));
    } catch { /* storage full or blocked */ }
  }

  private scheduleMirror(): void {
    if (this.mirrorTimer) clearTimeout(this.mirrorTimer);
    this.mirrorTimer = setTimeout(() => { this.mirrorTimer = null; this.writeMirror(); }, 150);
  }

  flush(): void {
    if (this.mirrorTimer) { clearTimeout(this.mirrorTimer); this.mirrorTimer = null; }
    this.writeMirror();
  }

  private setSnap(store: StoreName, value: Row): void {
    if (store === 'settings') { this.snap.settings = cleanSettings(value); return; }
    const list = this.snap[store] as unknown as Row[];
    const idx = list.findIndex(x => x.id === value.id);
    if (idx >= 0) list[idx] = value; else list.push(value);
  }

  async put(store: StoreName, value: Row): Promise<void> {
    this.setSnap(store, value);
    this.scheduleMirror();
    if (!this.db) return;
    try {
      const tx = this.db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value);
      await txDone(tx);
      this.lastError = null;
    } catch (e) { this.lastError = e instanceof Error ? e.message : String(e); }
  }

  async remove(store: StoreName, id: string): Promise<void> {
    if (store !== 'settings') {
      const list = this.snap[store] as unknown as Row[];
      const idx = list.findIndex(x => x.id === id);
      if (idx >= 0) list.splice(idx, 1);
    }
    this.scheduleMirror();
    if (!this.db) return;
    try {
      const tx = this.db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      await txDone(tx);
      this.lastError = null;
    } catch (e) { this.lastError = e instanceof Error ? e.message : String(e); }
  }

  async replace(next: Omit<Snapshot, 'reviews' | 'health' | 'game'> & { reviews?: WeeklyReview[]; health?: HealthLog[]; game?: GameRow[] }): Promise<void> {
    this.snap = this.clean({ ...next, reviews: next.reviews ?? [], health: next.health ?? [], game: next.game ?? [] });
    await this.syncAll();
  }

  private async syncAll(): Promise<void> {
    this.scheduleMirror();
    if (!this.db) return;
    try {
      const tx = this.db.transaction(STORES, 'readwrite');
      for (const s of STORES) {
        const os = tx.objectStore(s);
        os.clear();
        if (s === 'settings') os.put(this.snap.settings);
        else for (const row of this.snap[s] as unknown as Row[]) os.put(row);
      }
      await txDone(tx);
      this.lastError = null;
    } catch (e) { this.lastError = e instanceof Error ? e.message : String(e); }
  }

  async wipe(): Promise<void> {
    this.snap = emptySnapshot();
    if (this.mirrorTimer) { clearTimeout(this.mirrorTimer); this.mirrorTimer = null; }
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(MIRROR_KEY); } catch { /* ignore */ }
    if (!this.db) return;
    try {
      const tx = this.db.transaction(STORES, 'readwrite');
      for (const s of STORES) tx.objectStore(s).clear();
      await txDone(tx);
      this.lastError = null;
    } catch { /* ignore */ }
  }
}
