import { useId, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Droplets, Footprints, LockKeyhole, Minus, Moon, Pill, Plus, Sun } from 'lucide-react';
import wellbeingArt from '../assets/images/pip-wellbeing.webp';
import { HEALTH_LIMITS, type HealthEnergy, type HealthValues } from '../data/adhdData';
import type { HealthDay } from '../lib/analytics';
import { PRESS, SPRING } from './Motion';
import './health-panel.css';

const METRICS = [
  { key: 'water', label: 'Water', unit: 'glasses', step: 1, icon: Droplets },
  { key: 'sleepHours', label: 'Sleep', unit: 'hours last night', step: 0.5, icon: Moon },
  { key: 'moveMin', label: 'Movement', unit: 'minutes', step: 5, icon: Footprints },
  { key: 'outsideMin', label: 'Daylight', unit: 'minutes outside', step: 5, icon: Sun },
] as const;

const ENERGY_LEVELS: { value: HealthEnergy; label: string }[] = [
  { value: 1, label: 'Very low' }, { value: 2, label: 'Low' },
  { value: 3, label: 'Steady' }, { value: 4, label: 'Good' }, { value: 5, label: 'High' },
];

const QUICK_LOG = [
  { kind: 'water', label: 'Water', amount: '+1 glass', icon: Droplets },
  { kind: 'move', label: 'Movement', amount: '+10 min', icon: Footprints },
  { kind: 'outside', label: 'Outside', amount: '+10 min', icon: Sun },
] as const;

type Metric = (typeof METRICS)[number];

export function HealthPanel({ series, date, saved, pending, draft, onDraft, onSave, onLogQuick }: {
  series: HealthDay[];
  date: number;
  saved: boolean;
  pending: boolean;
  draft: HealthValues;
  onDraft: (patch: Partial<HealthValues>) => void;
  onSave: () => void;
  onLogQuick: (kind: (typeof QUICK_LOG)[number]['kind']) => void;
}) {
  const titleId = useId();
  const [metric, setMetric] = useState<Metric>(METRICS[0]);
  const week = series.slice(-7);
  const logged = week.map(day => day[metric.key]).filter((value): value is number => value !== null);
  const average = logged.length ? logged.reduce((sum, value) => sum + value, 0) / logged.length : null;
  const weeklyAverage = average === null ? null : Number(average.toFixed(1));
  const averageUnit = metric.key === 'water' && weeklyAverage === 1 ? 'glass' : metric.unit;
  const ceiling = Math.max(1, ...logged);
  const energyLabel = ENERGY_LEVELS.find(level => level.value === draft.energy)?.label;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) onSave();
  };

  return (
    <section className="health-panel" aria-labelledby={titleId}>
      <header className="health-heading" data-tour="health">
        <div>
          <h2 id={titleId}>Health check-in</h2>
          <p>Log what feels useful today. You can leave the rest blank.</p>
        </div>
        <time dateTime={new Date(date).toISOString()}>
          {new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </time>
      </header>

      <div className="health-layout">
        <form onSubmit={submit} className="health-surface health-log">
          <div className="health-pane-head">
            <h3>Today's log</h3>
            <span className={`health-status${saved && !pending ? ' is-saved' : ''}`} role="status">
              {saved && !pending && <Check size={13} aria-hidden />}
              {pending ? 'Unsaved changes' : saved ? 'Saved' : 'Not logged yet'}
            </span>
          </div>

          <div className="health-fields">
            {METRICS.map(entry => (
              <ReadingRow key={entry.key} metric={entry} value={draft[entry.key]}
                onChange={value => onDraft({ [entry.key]: value })} />
            ))}
          </div>

          <div className="health-energy">
            <div className="health-energy-head">
              <h4>Energy right now</h4>
              <span>{energyLabel ?? 'Optional'}</span>
            </div>
            <div className="health-energy-options" role="group" aria-label="Energy right now">
              {ENERGY_LEVELS.map(({ value, label }) => (
                <button type="button" key={value} aria-label={`${label} energy, ${value} of 5`}
                  aria-pressed={draft.energy === value} title={label}
                  onClick={() => onDraft({ energy: draft.energy === value ? null : value })}>
                  {value}
                </button>
              ))}
            </div>
            <div className="health-energy-scale" aria-hidden="true"><span>Very low</span><span>High</span></div>
          </div>

          <label className="health-medication">
            <span className="health-medication-name"><Pill size={17} aria-hidden /> Medication taken today</span>
            <input type="checkbox" checked={draft.medsTaken === true}
              onChange={event => onDraft({ medsTaken: event.currentTarget.checked ? true : null })} />
          </label>

          <div className="health-save">
            <motion.button type="submit" className="health-save-button" disabled={!pending} whileTap={pending ? PRESS : undefined}>
              {saved ? 'Update check-in' : 'Save check-in'}
            </motion.button>
            <span><LockKeyhole size={13} aria-hidden /> Stored on this device</span>
          </div>
        </form>

        <div className="health-sidebar">
          <section className="health-surface health-week" aria-label="Health history">
            <div className="health-pane-head">
              <h3>Your week</h3>
              <span className="health-muted">Last 7 days</span>
            </div>
            <div className="health-trend-tabs" role="group" aria-label="Health trend">
              {METRICS.map(entry => (
                <button type="button" key={entry.key} aria-pressed={metric.key === entry.key} onClick={() => setMetric(entry)}>
                  {entry.label}
                </button>
              ))}
            </div>

            {weeklyAverage === null ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="health-week-empty">
                <img src={wellbeingArt} alt="Pip taking a sip of water on a bench" width={880} height={587} />
                <div>
                  <p>No {metric.label.toLowerCase()} logged yet</p>
                  <span>Your first entry will show up here.</span>
                </div>
              </motion.div>
            ) : (
              <motion.div key={metric.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="health-history" data-metric={metric.key}>
                <div className="health-history-summary">
                  <p className="display"><strong>{weeklyAverage}</strong> <span>{averageUnit}</span></p>
                  <span className="health-muted">Average across {logged.length} {logged.length === 1 ? 'day' : 'days'} logged</span>
                </div>
                <ol className="health-bars" aria-label={`Daily ${metric.label.toLowerCase()} readings`}>
                  {week.map((day, index) => {
                    const value = day[metric.key];
                    const label = new Date(day.day).toLocaleDateString('en-US', { weekday: 'short' });
                    const latest = index === week.length - 1;
                    return (
                      <li key={day.day} className={latest ? 'is-today' : undefined}
                        title={`${label}: ${value === null ? 'Not logged' : `${value} ${metric.unit}`}`}>
                        <span className="sr-only">{label}: {value === null ? 'Not logged' : `${value} ${metric.unit}`}</span>
                        <span aria-hidden="true" className="health-bars-value">{value ?? ''}</span>
                        <span aria-hidden="true" className="health-bar-slot">
                          {value === null ? <span className="health-missing-mark" /> : (
                            <motion.span className="health-bar" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={SPRING}
                              style={{ height: value > 0 ? `${(value / ceiling) * 100}%` : 3 }} />
                          )}
                        </span>
                        <span aria-hidden="true" className="health-bar-day">{latest ? 'Today' : label}</span>
                      </li>
                    );
                  })}
                </ol>
              </motion.div>
            )}
          </section>

          <section className="health-surface health-quick" aria-label="Quick health log">
            <div className="health-pane-head">
              <h3>Quick log</h3>
              <span className="health-muted">Saves in one tap</span>
            </div>
            <div className="health-quick-actions">
              {QUICK_LOG.map(({ kind, label, amount, icon: Icon }) => (
                <motion.button key={kind} type="button" aria-label={`Quick log ${label.toLowerCase()}, ${amount}`}
                  whileTap={PRESS} onClick={() => onLogQuick(kind)}>
                  <Icon size={16} aria-hidden />
                  <span>{label}</span>
                  <strong>{amount}</strong>
                </motion.button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

function ReadingRow({ metric, value, onChange }: { metric: Metric; value: number | null; onChange: (value: number | null) => void }) {
  const id = useId();
  const [typing, setTyping] = useState<string | null>(null);
  const Icon = metric.icon;
  const max = HEALTH_LIMITS[metric.key];
  const normalize = (number: number) => Math.min(max, Math.max(0, metric.key === 'sleepHours' ? Math.round(number * 2) / 2 : Math.round(number)));
  const adjust = (difference: number) => {
    setTyping(null);
    onChange(normalize((value ?? 0) + difference));
  };

  return (
    <div className="health-field" data-metric={metric.key}>
      <label className="health-field-label" htmlFor={id}>
        <span className="health-field-icon"><Icon size={17} aria-hidden /></span>
        <span><strong>{metric.label}</strong><span className="health-unit">{metric.unit}</span></span>
      </label>
      <div className="health-stepper">
        <button type="button" aria-label={`Decrease ${metric.label.toLowerCase()}`} onClick={() => adjust(-metric.step)} disabled={value === null || value === 0}>
          <Minus size={16} aria-hidden />
        </button>
        <input id={id} name={metric.key} inputMode={metric.key === 'sleepHours' ? 'decimal' : 'numeric'}
          autoComplete="off" placeholder="-" value={typing ?? value ?? ''} maxLength={metric.key === 'sleepHours' ? 5 : 3}
          aria-label={`${metric.label} (${metric.unit})`} onBlur={() => setTyping(null)}
          onChange={event => {
            const raw = event.currentTarget.value;
            const pattern = metric.key === 'sleepHours' ? /^\d*([.,]\d*)?$/ : /^\d*$/;
            if (!pattern.test(raw)) return;
            setTyping(raw);
            if (!raw) onChange(null);
            else if (/\d/.test(raw)) onChange(normalize(Number(raw.replace(',', '.'))));
          }} />
        <button type="button" aria-label={`Increase ${metric.label.toLowerCase()}`} onClick={() => adjust(metric.step)} disabled={value !== null && value >= max}>
          <Plus size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}