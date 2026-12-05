import { useId, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Droplets, Footprints, LockKeyhole, Minus, Moon, Pill, Plus, Sun } from 'lucide-react';
import wellbeingArt from '../assets/images/pip-wellbeing.webp';
import { HEALTH_LIMITS, type HealthEnergy, type HealthValues } from '../data/adhdData';
import type { HealthDay } from '../lib/analytics';
import { PRESS, SPRING } from './Motion';
import { useT, useLang } from '../lib/i18n';
import './health-panel.css';

const METRICS = [
  { key: 'water', label: 'hpWater', unit: 'hpWaterU', step: 1, icon: Droplets },
  { key: 'sleepHours', label: 'hpSleep', unit: 'hpSleepU', step: 0.5, icon: Moon },
  { key: 'moveMin', label: 'hpMove', unit: 'hpMoveU', step: 5, icon: Footprints },
  { key: 'outsideMin', label: 'hpOut', unit: 'hpOutU', step: 5, icon: Sun },
] as const;

const ENERGY_LEVELS: { value: HealthEnergy; label: string }[] = [
  { value: 1, label: 'hpVLow' }, { value: 2, label: 'hpLow' },
  { value: 3, label: 'hpSteady' }, { value: 4, label: 'hpGood' }, { value: 5, label: 'hpHigh' },
];

const QUICK_LOG = [
  { kind: 'water', label: 'hpQWater', amount: 'hpQGlass', icon: Droplets },
  { kind: 'move', label: 'hpQMove', amount: 'hpQ10', icon: Footprints },
  { kind: 'outside', label: 'hpQOut', amount: 'hpQ10', icon: Sun },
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
  const tr = useT();
  const lang = useLang();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
  const titleId = useId();
  const [metric, setMetric] = useState<Metric>(METRICS[0]);
  const week = series.slice(-7);
  const logged = week.map(day => day[metric.key]).filter((value): value is number => value !== null);
  const average = logged.length ? logged.reduce((sum, value) => sum + value, 0) / logged.length : null;
  const weeklyAverage = average === null ? null : Number(average.toFixed(1));
  const averageUnit = metric.key === 'water' && weeklyAverage === 1 ? L('hpGlass') : L(metric.unit);
  const ceiling = Math.max(1, ...logged);
  const energyLabel = ENERGY_LEVELS.find(level => level.value === draft.energy)?.label;
  const energyLabelT = energyLabel ? L(energyLabel) : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) onSave();
  };

  return (
    <section className="health-panel" aria-labelledby={titleId}>
      <header className="health-heading" data-tour="health">
        <div>
          <h2 id={titleId}>{tr.hpTitle}</h2>
          <p>{tr.hpSub}</p>
        </div>
        <time dateTime={new Date(date).toISOString()}>
          {new Date(date).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </time>
      </header>

      <div className="health-layout">
        <form onSubmit={submit} className="health-surface health-log">
          <div className="health-pane-head">
            <h3>{tr.hpTodayLog}</h3>
            <span className={`health-status${saved && !pending ? ' is-saved' : ''}`} role="status">
              {saved && !pending && <Check size={13} aria-hidden />}
              {pending ? tr.hpUnsaved : saved ? tr.hpSaved : tr.hpNotYet}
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
              <h4>{tr.hpEnergyNow}</h4>
              <span>{energyLabelT ?? tr.hpOptional}</span>
            </div>
            <div className="health-energy-options" role="group" aria-label="Energy right now">
              {ENERGY_LEVELS.map(({ value, label }) => (
                <button type="button" key={value} aria-label={`${label} energy, ${value} of 5`}
                  aria-pressed={draft.energy === value} title={L(label)}
                  onClick={() => onDraft({ energy: draft.energy === value ? null : value })}>
                  {value}
                </button>
              ))}
            </div>
            <div className="health-energy-scale" aria-hidden="true"><span>{L("hpVLow")}</span><span>{L("hpHigh")}</span></div>
          </div>

          <label className="health-medication">
            <span className="health-medication-name"><Pill size={17} aria-hidden /> {tr.hpMeds}</span>
            <input type="checkbox" checked={draft.medsTaken === true}
              onChange={event => onDraft({ medsTaken: event.currentTarget.checked ? true : null })} />
          </label>

          <div className="health-save">
            <motion.button type="submit" className="health-save-button" disabled={!pending} whileTap={pending ? PRESS : undefined}>
              {saved ? tr.hpUpdate : tr.hpSave}
            </motion.button>
            <span><LockKeyhole size={13} aria-hidden /> {tr.hpLocal}</span>
          </div>
        </form>

        <div className="health-sidebar">
          <section className="health-surface health-week" aria-label="Health history">
            <div className="health-pane-head">
              <h3>{tr.hpWeek}</h3>
              <span className="health-muted">{tr.hpLast7}</span>
            </div>
            <div className="health-trend-tabs" role="group" aria-label="Health trend">
              {METRICS.map(entry => (
                <button type="button" key={entry.key} aria-pressed={metric.key === entry.key} onClick={() => setMetric(entry)}>
                  {L(entry.label)}
                </button>
              ))}
            </div>

            {weeklyAverage === null ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="health-week-empty">
                <img src={wellbeingArt} alt="Pip taking a sip of water on a bench" width={880} height={587} />
                <div>
                  <p>{tr.hpNoLog(L(metric.label).toLowerCase())}</p>
                  <span>{tr.hpFirstEntry}</span>
                </div>
              </motion.div>
            ) : (
              <motion.div key={metric.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="health-history" data-metric={metric.key}>
                <div className="health-history-summary">
                  <p className="display"><strong>{weeklyAverage}</strong> <span>{averageUnit}</span></p>
                  <span className="health-muted">{tr.hpAvg(logged.length)}</span>
                </div>
                <ol className="health-bars" aria-label={`Daily readings`}>
                  {week.map((day, index) => {
                    const value = day[metric.key];
                    const label = new Date(day.day).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'short' });
                    const latest = index === week.length - 1;
                    return (
                      <li key={day.day} className={latest ? 'is-today' : undefined}
                        title={`${label}: ${value === null ? tr.hpNotLogged : `${value} ${L(metric.unit)}`}`}>
                        <span className="sr-only">{label}: {value === null ? tr.hpNotLogged : `${value} ${L(metric.unit)}`}</span>
                        <span aria-hidden="true" className="health-bars-value">{value ?? ''}</span>
                        <span aria-hidden="true" className="health-bar-slot">
                          {value === null ? <span className="health-missing-mark" /> : (
                            <motion.span className="health-bar" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={SPRING}
                              style={{ height: value > 0 ? `${(value / ceiling) * 100}%` : 3 }} />
                          )}
                        </span>
                        <span aria-hidden="true" className="health-bar-day">{latest ? tr.today : label}</span>
                      </li>
                    );
                  })}
                </ol>
              </motion.div>
            )}
          </section>

          <section className="health-surface health-quick" aria-label="Quick health log">
            <div className="health-pane-head">
              <h3>{tr.hpQuickLog}</h3>
              <span className="health-muted">{tr.hpOneTap}</span>
            </div>
            <div className="health-quick-actions">
              {QUICK_LOG.map(({ kind, label, amount, icon: Icon }) => (
                <motion.button key={kind} type="button" aria-label={`Quick log`}
                  whileTap={PRESS} onClick={() => onLogQuick(kind)}>
                  <Icon size={16} aria-hidden />
                  <span>{L(label)}</span>
                  <strong>{L(amount)}</strong>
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
  const tr = useT();
  const L = (k: string) => String((tr as unknown as Record<string, string>)[k] ?? k);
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
        <span><strong>{L(metric.label)}</strong><span className="health-unit">{L(metric.unit)}</span></span>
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