import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, Check, ChevronDown, Clock, Play, Plus, X } from 'lucide-react';
import { ItemView } from '../data/adhdData';
import { fmtHour } from '../lib/analytics';
import { IconCircle } from './Pieces';
import { SPRING } from './Motion';

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 8 AM .. 10 PM

export function DayTimeline({
  items, now, isDark, onSchedule, onFocus, onComplete,
}: {
  items: ItemView[];
  now: number;
  isDark: boolean;
  onSchedule: (id: string, hour: number | null) => void;
  onFocus: (item: ItemView) => void;
  onComplete: (id: string) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overHour, setOverHour] = useState<number | null>(null);
  const [pickingFor, setPickingFor] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<number[]>([]);

  const dragging = dragId !== null;
  const isOpen = (h: number) => dragging || expanded.includes(h);

  const openTodos = items.filter(i => i.type === 'todo' && i.status !== 'Completed');
  const scheduled = openTodos.filter(i => typeof i.scheduledHour === 'number');
  const unscheduled = openTodos.filter(i => typeof i.scheduledHour !== 'number');
  const currentHour = new Date(now).getHours();

  const byHour = new Map<number, ItemView[]>();
  for (const it of scheduled) {
    const h = it.scheduledHour as number;
    byHour.set(h, [...(byHour.get(h) ?? []), it]);
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Visual day schedule</p>
          <h3 className="mt-1.5 text-[20px] leading-tight">Drop goals into real hours</h3>
          <p className="mt-1 text-[13px] font-medium text-[var(--ink2)]">
            Drag an open goal into an hour, or tap Slot to pick one. Saved on this device.
          </p>
        </div>
        <span className="mono inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink2)]">
          <CalendarClock className="w-4 h-4 text-[var(--ink3)]" /> {scheduled.length} slotted · {unscheduled.length} waiting
        </span>
      </div>

      {openTodos.length === 0 ? (
        /* Nothing to place: say so in one quiet block instead of fifteen empty rows. */
        <div className="mt-5 rounded-[14px] bg-[var(--surface2)] px-5 py-8 text-center">
          <p className="text-[15px] font-medium text-[var(--ink)]">Nothing to schedule yet.</p>
          <p className="mx-auto mt-1 max-w-[40ch] text-[13px] leading-relaxed text-[var(--ink2)]">
            Add a goal above and it will appear here, ready to drop into an hour of your day.
          </p>
        </div>
      ) : (
      <div className="mt-5 grid gap-5 items-start 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Unscheduled tray */}
        <div className="rounded-[14px] bg-[var(--surface2)] p-4">
          <p className="eyebrow">Unscheduled goals ({unscheduled.length})</p>
          {unscheduled.length === 0 ? (
            <p className="mt-3 text-[13px] font-bold text-[var(--ink2)]">Every open goal is slotted into your day.</p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {unscheduled.map(item => {
                const picking = pickingFor === item.id;
                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={e => { setDragId(item.id); e.dataTransfer.setData('text/plain', item.id); }}
                    onDragEnd={() => { setDragId(null); setOverHour(null); }}
                    className={`rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-3 transition-all cursor-grab active:cursor-grabbing ${dragId === item.id ? 'opacity-50 scale-95' : 'hover:border-[var(--accent)]/60'}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <IconCircle domain={item.domain} isDark={isDark} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium">{item.title}</p>
                        <p className="mono text-[11px] font-bold text-[var(--ink3)]">{item.timeEstimateMin}m · {item.energy}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickingFor(picking ? null : item.id)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer hover:bg-[var(--accent)] hover:text-white transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Slot
                      </button>
                    </div>
                    <AnimatePresence>
                      {picking && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2.5 pt-2.5 border-t border-[var(--line)] flex flex-wrap gap-1.5 overflow-hidden"
                        >
                          {HOURS.map(h => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => { onSchedule(item.id, h); setPickingFor(null); }}
                              className={`mono rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${h === currentHour ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface2)] text-[var(--ink2)] hover:bg-[var(--ink)] hover:text-[var(--bg)]'}`}
                            >
                              {fmtHour(h)}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Hour slots: empty stretches collapse into one slim row, so the day reads at a glance */}
        <div className="space-y-1.5">
          {(() => {
            const rows: Array<{ kind: 'full'; h: number } | { kind: 'collapsed'; hours: number[] }> = [];
            let run: number[] = [];
            for (const h of HOURS) {
              const busy = (byHour.get(h)?.length ?? 0) > 0;
              if (busy || h === currentHour || isOpen(h)) {
                if (run.length) { rows.push({ kind: 'collapsed', hours: run }); run = []; }
                rows.push({ kind: 'full', h });
              } else {
                run.push(h);
              }
            }
            if (run.length) rows.push({ kind: 'collapsed', hours: run });
            return rows.map(row => {
              if (row.kind === 'collapsed') {
                const from = row.hours[0];
                const to = row.hours[row.hours.length - 1];
                return (
                  <button
                    key={`collapsed-${from}`}
                    type="button"
                    onClick={() => setExpanded(e => [...e, ...row.hours])}
                    className="group relative flex w-full items-center gap-3 rounded-[14px] border border-dashed border-[var(--line)] bg-transparent px-2.5 py-1.5 text-left cursor-pointer transition-colors hover:border-[var(--line-strong)]"
                  >
                    <span className="mono w-[52px] shrink-0 pr-2 border-r border-[var(--line)] text-right text-[11px] font-semibold text-[var(--ink3)]">{fmtHour(from)}</span>
                    <span className="text-[11.5px] font-bold text-[var(--ink3)]">{row.hours.length === 1 ? '1 open hour' : `${row.hours.length} open hours`} · until {fmtHour(to)}</span>
                    <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--ink3)] transition-opacity opacity-0 group-hover:opacity-100" />
                  </button>
                );
              }
              const h = row.h;
              const slotItems = byHour.get(h) ?? [];
              const isNow = h === currentHour;
              const isOver = overHour === h;
              return (
              <div
                key={h}
                onDragOver={e => { e.preventDefault(); setOverHour(h); }}
                onDragLeave={() => setOverHour(cur => (cur === h ? null : cur))}
                onDrop={e => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || dragId;
                  if (id) onSchedule(id, h);
                  setDragId(null);
                  setOverHour(null);
                }}
                className={`relative flex items-stretch gap-3 rounded-[14px] border p-2.5 transition-all ${
                  isOver
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] scale-[1.01]'
                    : isNow
                      ? 'border-[var(--accent)]/45 bg-[var(--surface2)]'
                      : dragging && slotItems.length === 0
                        ? 'border-dashed border-[var(--line-strong)] bg-transparent'
                        : 'border-[var(--line)] bg-[var(--surface)]'
                }`}
              >
                <div className="w-[52px] shrink-0 flex flex-col justify-center items-end pr-2 border-r border-[var(--line)]">
                  <span className={`mono text-xs font-semibold ${isNow ? 'text-[var(--accent)]' : 'text-[var(--ink3)]'}`}>{fmtHour(h)}</span>
                  {isNow && (
                    <span className="flex items-center gap-1.5">
                      <span className="now-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--accent)]">Now</span>
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 min-h-[36px] flex flex-col justify-center gap-1.5">
                  {slotItems.length === 0 ? (
                    <span className={`text-xs font-bold ${isOver || dragging ? 'text-[var(--accent)]' : 'text-[var(--ink3)]/70'}`}>
                      {isOver ? 'Drop goal here' : dragging ? 'Drop into this hour' : 'Open hour'}
                    </span>
                  ) : (
                    slotItems.map(it => (
                      <motion.div
                        key={it.id}
                        layout
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-wrap items-center gap-2 rounded-[10px] bg-[var(--surface2)] px-2.5 py-1.5 border border-[var(--line)]"
                      >
                        <IconCircle domain={it.domain} isDark={isDark} size="sm" />
                        <div className="min-w-0 flex-1 basis-[120px]">
                          <p className="truncate text-[13px] font-medium">{it.title}</p>
                          <p className="mono text-[10.5px] font-bold text-[var(--ink3)]"><Clock className="w-3 h-3 inline mr-0.5" />{it.timeEstimateMin}m · {it.energy}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button type="button" onClick={() => onFocus(it)} title="Focus now" aria-label={`Focus on ${it.title}`}
                            className="w-7 h-7 rounded-full bg-[var(--accent)] text-white flex items-center justify-center cursor-pointer transition-colors">
                            <Play className="w-3 h-3 fill-current" />
                          </button>
                          <button type="button" onClick={() => onComplete(it.id)} title="Done!" aria-label={`Mark ${it.title} done`}
                            className="w-7 h-7 rounded-full bg-[var(--green-soft)] text-[var(--green)] flex items-center justify-center cursor-pointer hover:bg-[var(--green)] hover:text-white transition-colors">
                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                          </button>
                          <button type="button" onClick={() => onSchedule(it.id, null)} aria-label="Unschedule" title="Remove from slot"
                            className="w-7 h-7 rounded-full text-[var(--ink3)] hover:bg-[var(--surface)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
              );
            });
          })()}
        </div>
      </div>
      )}
    </motion.div>
  );
}
