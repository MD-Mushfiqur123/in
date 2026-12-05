import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ActivityEvent, type DomainSegment } from '../data/adhdData';
import { domainColor } from './Pieces';
import { SPRING } from './Motion';
import { useT, domainLabel } from '../lib/i18n';

export function RecentSessions({ events, now, isDark }: { events: ActivityEvent[]; now: number; isDark: boolean }) {
  const tr = useT();
  const ago = (at: number): string => {
    const m = Math.max(1, Math.round((now - at) / 60000));
    if (m < 60) return tr.rsMin(m);
    const h = Math.floor(m / 60);
    if (h < 24) return tr.rsHour(h);
    const d = Math.floor(h / 24);
    return d === 1 ? tr.rsYesterday : tr.rsDay(d);
  };
  const recent = useMemo(
    () => events.filter(e => e.type === 'focus' || e.type === 'bodydouble').sort((a, b) => b.at - a.at).slice(0, 8),
    [events],
  );
  if (!recent.length) return null;
  const total = recent.reduce((a, e) => a + (e.value ?? 0), 0);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}
      className="card p-5" aria-label="Recent focus sessions"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="eyebrow !text-[var(--accent)]">{tr.rsKicker}</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{tr.rsTitle}</h3>
        </div>
        <p className="mono text-xs font-bold text-[var(--ink3)]">{tr.rsTotal(total, recent.length)}</p>
      </div>
      <ul className="mt-3 divide-y divide-[var(--line)]">
        {recent.map(e => (
          <li key={e.id} className="flex items-center gap-3 py-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: domainColor(e.domain as DomainSegment, isDark) }} />
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-[var(--ink)]">
              {e.type === 'bodydouble' ? tr.rsBody : tr.rsFocusS}
              <span className="ml-2 text-[11px] font-bold text-[var(--ink3)]">{domainLabel(tr, e.domain ?? 'Focus')}</span>
            </span>
            <span className="mono shrink-0 text-[12px] font-bold text-[var(--ink)]">{e.value ?? 0}m</span>
            <span className="shrink-0 text-[11px] font-bold text-[var(--ink3)]">{ago(e.at)}</span>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}
