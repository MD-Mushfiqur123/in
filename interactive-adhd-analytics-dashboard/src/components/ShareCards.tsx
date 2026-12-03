import { useEffect, useMemo, useState } from 'react';
import { Download, ImageDown, Loader2 } from 'lucide-react';
import { ActivityEvent } from '../data/adhdData';
import { TREE_MINUTES, treeStats } from '../lib/grove';
import { downloadBlob, renderMonthCard, renderStreakCard } from '../lib/sharecard';

const MILESTONE_BADGE = [7, 14, 30, 50, 100];

const useCard = (render: () => Promise<Blob>, deps: unknown[]) => {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    setBusy(true);
    render()
      .then(b => { if (alive) setUrl(URL.createObjectURL(b)); })
      .catch(() => { if (alive) setUrl(null); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { url, busy };
};

const CardFrame = ({ title, sub, url, busy, filename, onDone }: {
  title: string; sub: string; url: string | null; busy: boolean; filename: string; onDone: () => void;
}) => (
  <div className="rounded-[14px] border border-[var(--line)] bg-[var(--surface2)] p-3">
    <p className="text-[13px] font-semibold text-[var(--ink)]">{title}</p>
    <p className="mt-0.5 text-[12px] font-medium text-[var(--ink2)]">{sub}</p>
    <div className="mt-3 aspect-[4/5] overflow-hidden rounded-[10px] bg-[var(--surface3)]">
      {busy && (
        <div className="flex h-full items-center justify-center text-[var(--ink3)]"><Loader2 className="h-5 w-5 animate-spin" /></div>
      )}
      {!busy && url && <img src={url} alt={title} className="h-full w-full object-cover" />}
      {!busy && !url && (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--ink3)]">
          <ImageDown className="h-6 w-6" />
          <p className="px-6 text-center text-[11px] font-bold">Card preview could not render here, but download still works.</p>
        </div>
      )}
    </div>
    <button type="button" disabled={busy} onClick={() => {
      if (!url) return;
      fetch(url).then(r => r.blob()).then(b => { downloadBlob(b, filename); onDone(); }).catch(() => {});
    }}
      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--ink)] py-2.5 text-xs font-semibold text-[var(--bg)] cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-40">
      <Download className="h-3.5 w-3.5" /> Download PNG
    </button>
  </div>
);

export function ShareCards({ events, now, streak, best, level, rank, name, onDownload }: {
  events: ActivityEvent[]; now: number; streak: number; best: number; level: number; rank: string;
  name: string; onDownload: (what: string) => void;
}) {
  const grove = useMemo(() => treeStats(events, now), [events, now]);
  const month = useMemo(() => {
    const d = new Date(now);
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    let wins = 0;
    let minutes = 0;
    for (const e of events) {
      if (e.at < monthStart) continue;
      if (e.type === 'completed') wins += 1;
      else if (e.type === 'focus' || e.type === 'bodydouble') minutes += e.value ?? 0;
    }
    return { wins, minutes, trees: Math.floor(minutes / TREE_MINUTES), label: d.toLocaleDateString([], { month: 'long' }) };
  }, [events, now]);

  const focusHours = Math.round((grove.minutes / 60) * 10) / 10;
  const monthHours = Math.round((month.minutes / 60) * 10) / 10;
  const dateLabel = new Date(now).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });

  const streakCard = useCard(
    () => renderStreakCard({ name, streak, best, level, rank, focusHours, trees: grove.trees, dateLabel }),
    [name, streak, best, level, rank, focusHours, grove.trees, dateLabel],
  );
  const monthCard = useCard(
    () => renderMonthCard({ name, monthLabel: month.label, wins: month.wins, focusHours: monthHours, best, trees: month.trees, level, rank, dateLabel }),
    [name, month.label, month.wins, monthHours, best, month.trees, level, rank, dateLabel],
  );

  const nextMilestone = MILESTONE_BADGE.find(m => m > streak) ?? null;

  return (
    <section className="card p-4 sm:p-5" aria-label="Share cards">
      <p className="eyebrow !text-[var(--accent)]">Show it off</p>
      <h3 className="mt-1 text-[17px] font-semibold tracking-tight text-[var(--ink)]">Streak cards, ready for social media</h3>
      <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">
        {streak > 0
          ? `You are ${streak} day${streak === 1 ? '' : 's'} in. ${nextMilestone ? `Next badge drop: ${nextMilestone} days.` : 'Every milestone badge is already yours.'}`
          : 'Finish your daily goal tomorrow to start a streak — the card updates itself.'}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <CardFrame
          title={`${streak || 0}-day streak card`}
          sub="Your current streak with level, focus time and grove."
          url={streakCard.url} busy={streakCard.busy}
          filename={`flow-streak-${streak || 0}-days.png`}
          onDone={() => onDownload('streak')}
        />
        <CardFrame
          title={`${month.label} recap card`}
          sub={`${month.wins} wins · ${monthHours}h focus · ${month.trees} trees so far.`}
          url={monthCard.url} busy={monthCard.busy}
          filename={`flow-recap-${month.label.toLowerCase()}.png`}
          onDone={() => onDownload('recap')}
        />
      </div>
    </section>
  );
}
