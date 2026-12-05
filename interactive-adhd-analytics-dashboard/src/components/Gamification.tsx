import { motion } from 'framer-motion';
import { Check, CircleDashed, Gift, Lock, ShoppingBag, Sparkles, Target } from 'lucide-react';
import type { ActivityEvent } from '../data/adhdData';
import type { ChallengeDef, QuestChain, ShopItem } from '../lib/game';
import { DEFAULT_PIP_IMG } from '../lib/game';
import { SPRING } from './Motion';

const kicker = 'eyebrow';
const primary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer transition-all hover:opacity-90 active:scale-95';
const ghost = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[13px] font-medium text-[var(--ink2)] cursor-pointer transition-all hover:border-[var(--ink3)] hover:text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed';

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[var(--surface3)] ring-1 ring-[var(--line)]">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: color }} />
    </div>
  );
}

export function WeeklyChallengeCard({ challenges, weekEvents, dailyGoal, claimedIds, onClaim, weekLabel }: {
  challenges: ChallengeDef[];
  weekEvents: ActivityEvent[];
  dailyGoal: number;
  claimedIds: Set<string>;
  onClaim: (c: ChallengeDef) => void;
  weekLabel: string;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={kicker}>Resets every Monday</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">Weekly challenges</h3>
        </div>
        <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">{weekLabel}</span>
      </div>
      <ul className="mt-4 space-y-3">
        {challenges.map(c => {
          const current = Math.min(c.target, c.metric(weekEvents, dailyGoal));
          const done = current >= c.target;
          const claimed = claimedIds.has(c.id);
          return (
            <li key={c.id} className="rounded-[16px] bg-[var(--surface2)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--ink)]">{c.title}</p>
                  <p className="mt-0.5 text-[12px] font-bold text-[var(--ink2)]">{c.desc}</p>
                  <p className="mt-1 text-[11px] font-bold text-[var(--ink3)]">{c.hint}</p>
                </div>
                {claimed ? (
                  <span className="mono flex shrink-0 items-center gap-1 rounded-full bg-[var(--green-soft,#E7F5E4)] px-3 py-1.5 text-[12px] font-semibold text-[var(--green)]"><Check className="h-3.5 w-3.5" /> +{c.reward} XP</span>
                ) : done ? (
                  <button type="button" onClick={() => onClaim(c)} className={`${primary} shrink-0`}><Gift className="h-4 w-4" /> Claim +{c.reward} XP</button>
                ) : (
                  <span className="mono shrink-0 rounded-full bg-[var(--surface3)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink3)]">{current}/{c.target}</span>
                )}
              </div>
              <div className="mt-3"><Bar pct={(current / c.target) * 100} color={done ? 'var(--green)' : 'var(--accent)'} /></div>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
}

export function QuestCard({ chains, allEvents, claimedIds, onClaim }: {
  chains: QuestChain[];
  allEvents: ActivityEvent[];
  claimedIds: Set<string>;
  onClaim: (q: QuestChain) => void;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div>
        <p className={kicker}>Story mode</p>
        <h3 className="mt-1.5 text-[20px] leading-tight">Quest chains</h3>
        <p className="mt-1 text-[13px] text-[var(--ink3)]">Long flights with three legs each. Finish every leg, earn a big reward.</p>
      </div>
      <ul className="mt-4 space-y-3">
        {chains.map(q => {
          const claimed = claimedIds.has(q.id);
          const steps = q.steps.map(s => ({ def: s, current: Math.min(s.target, s.metric(allEvents)) }));
          const allDone = steps.every(s => s.current >= s.def.target);
          return (
            <li key={q.id} className="rounded-[16px] bg-[var(--surface2)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--ink)]">{q.title}</p>
                  <p className="mt-0.5 text-[12px] font-bold text-[var(--ink2)]">{q.desc}</p>
                </div>
                {claimed ? (
                  <span className="mono flex shrink-0 items-center gap-1 rounded-full bg-[var(--green-soft,#E7F5E4)] px-3 py-1.5 text-[12px] font-semibold text-[var(--green)]"><Check className="h-3.5 w-3.5" /> +{q.reward} XP</span>
                ) : (
                  <span className="mono flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface3)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink3)]"><Sparkles className="h-3.5 w-3.5" /> {q.reward} XP</span>
                )}
              </div>
              <ol className="mt-3 space-y-2">
                {steps.map(({ def, current }, i) => {
                  const stepDone = current >= def.target;
                  return (
                    <li key={def.id} className="flex items-center gap-2.5">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${stepDone ? 'bg-[var(--green)] text-white' : 'bg-[var(--surface3)] text-[var(--ink3)]'}`}>
                        {stepDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="mono text-[11px] font-bold">{i + 1}</span>}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[13px] ${stepDone ? 'font-semibold text-[var(--ink)]' : 'font-medium text-[var(--ink2)]'}`}>{def.title} <span className="text-[var(--ink3)]">· {def.desc}</span></p>
                        <div className="mt-1"><Bar pct={(current / def.target) * 100} color={stepDone ? 'var(--green)' : 'var(--accent)'} /></div>
                      </div>
                      <span className="mono shrink-0 text-[11px] font-semibold text-[var(--ink3)]">{current}/{def.target}</span>
                    </li>
                  );
                })}
              </ol>
              {!claimed && (
                <button type="button" onClick={() => onClaim(q)} disabled={!allDone} className={`${ghost} mt-3 w-full`}>
                  {allDone ? <><Gift className="h-4 w-4" /> Claim chain reward</> : <><Lock className="h-4 w-4" /> Finish all legs to claim</>}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
}

export function PipShopCard({ items, xp, ownedIds, equippedId, lockedIds, onBuy, onEquip }: {
  items: ShopItem[];
  xp: number;
  ownedIds: Set<string>;
  equippedId: string | null;
  lockedIds?: Set<string>;
  onBuy: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
}) {
  const equipped = items.find(i => i.id === equippedId);
  const showcase = equipped?.img ?? DEFAULT_PIP_IMG;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={kicker}>Spend XP, not money</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">Pip's hangar shop</h3>
          <p className="mt-1 text-[13px] text-[var(--ink3)]">Dress Pip in outfits painted for this world. Everything you own stays on this device.</p>
        </div>
        <span className="mono rounded-full bg-[var(--surface2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)]">{xp} XP</span>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="overflow-hidden rounded-[16px] border border-[var(--line)]">
          <img src={showcase} alt={equipped ? `Pip wearing ${equipped.name}` : 'Pip the penguin aviator'} className="aspect-[3/2] w-full object-cover" />
          <div className="flex items-center justify-between gap-2 bg-[var(--surface2)] px-4 py-2.5">
            <p className="text-[13px] font-semibold text-[var(--ink)]">{equipped ? equipped.name : 'Classic Pip'}</p>
            <span className="mono text-[11px] font-semibold text-[var(--ink3)]">{equipped ? 'equipped' : 'default'}</span>
          </div>
        </div>
        <ul className="space-y-2">
          {items.map(item => {
            const owned = ownedIds.has(item.id);
            const isOn = equippedId === item.id;
            const locked = lockedIds?.has(item.id) ?? false;
            const affordable = xp >= item.price && !locked;
            return (
              <li key={item.id} className="flex items-center gap-3 rounded-[16px] bg-[var(--surface2)] p-2.5">
                <img src={item.img} alt="" className="h-14 w-20 shrink-0 rounded-[10px] object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[var(--ink)]">{item.name}</p>
                  <p className="truncate text-[11px] font-bold text-[var(--ink2)]">{item.desc}</p>
                  {locked ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)]"><Lock className="h-3 w-3" /> Finish the Storm Weatherer quest</p>
                  ) : (
                    <p className="mono mt-0.5 text-[11px] font-semibold text-[var(--ink3)]">{owned ? 'owned' : `${item.price} XP`}</p>
                  )}
                </div>
                {owned ? (
                  <button type="button" onClick={() => onEquip(item)} disabled={isOn}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ${isOn
                      ? 'flex items-center gap-1 bg-[var(--green-soft,#E7F5E4)] text-[var(--green)]'
                      : ghost}`}>
                    {isOn ? <><Check className="h-3.5 w-3.5" /> On</> : 'Wear'}
                  </button>
                ) : (
                  <button type="button" onClick={() => onBuy(item)} disabled={!affordable} title={locked ? 'Finish the Storm Weatherer quest chain to unlock' : undefined}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all inline-flex items-center gap-1.5 ${affordable
                      ? 'bg-[var(--accent)] text-white cursor-pointer hover:opacity-90 active:scale-95'
                      : 'bg-[var(--surface3)] text-[var(--ink3)] cursor-not-allowed'}`}>
                    {affordable ? <><ShoppingBag className="h-3.5 w-3.5" /> Buy</> : <><Target className="h-3.5 w-3.5" /> {item.price - xp}</>}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink3)]">
        <CircleDashed className="h-3.5 w-3.5" /> Buying spends XP, so your level can dip — that is the deal, outfits cost progress.
      </p>
    </motion.section>
  );
}

/* ---------------- Pip evolution: propeller → jet → rocket ---------------- */
export interface EvolutionTier {
  level: number;
  name: string;
  desc: string;
  image: string;
}

export function EvolutionCard({ tiers, level }: { tiers: EvolutionTier[]; level: number }) {
  const current = [...tiers].reverse().find(t => level >= t.level) ?? tiers[0];
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={kicker}>Every 5 levels, a new craft</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">Pip's hangar</h3>
        </div>
        <span className="mono flex items-center gap-1.5 rounded-full bg-[var(--accent)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" /> Now flying: {current.name}
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {tiers.map(t => {
          const unlocked = level >= t.level;
          const active = current.level === t.level;
          return (
            <div key={t.level}
              className={`overflow-hidden rounded-[16px] border ${active ? 'border-[var(--accent)]' : 'border-[var(--line)]'} ${unlocked ? 'bg-[var(--surface2)]' : 'bg-[var(--surface2)] opacity-70'}`}>
              <div className="relative">
                <img src={t.image} alt={t.name} className={`h-28 w-full object-cover ${unlocked ? '' : 'grayscale'}`} loading="lazy" />
                {!unlocked && (
                  <span className="absolute inset-0 grid place-items-center bg-[var(--bg)]/40">
                    <span className="mono inline-flex items-center gap-1 rounded-full bg-[var(--ink)] px-3 py-1.5 text-[11px] font-semibold text-[var(--bg)]">
                      <Lock className="h-3 w-3" /> Level {t.level}
                    </span>
                  </span>
                )}
                {active && (
                  <span className="absolute left-2 top-2 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Flying</span>
                )}
              </div>
              <div className="p-3">
                <p className="text-[13px] font-semibold text-[var(--ink)]">{t.name}</p>
                <p className="mt-0.5 text-[11px] font-bold leading-snug text-[var(--ink3)]">{t.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
