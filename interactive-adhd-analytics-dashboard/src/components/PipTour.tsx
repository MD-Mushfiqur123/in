import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronRight, Compass, X } from 'lucide-react';
import flightArt from '../assets/images/hero-plane.jpg';
import mapArt from '../assets/images/tour-map.jpg';
import focusArt from '../assets/images/pip-focus.webp';
import captureArt from '../assets/images/pip-capture.webp';
import wellbeingArt from '../assets/images/pip-wellbeing.webp';
import quietArt from '../assets/images/pip-quiet.webp';
import restArt from '../assets/images/metime.jpg';
import { PRESS } from './Motion';
import './pip-tour.css';

type Artwork = { src: string; alt: string; position?: string; thumbnail?: string };
type Chapter = { label: string; title: string; body: string; artwork: Artwork; target?: string };

const flight: Artwork = { src: flightArt, alt: 'Pip piloting a little orange plane', position: 'right 47%', thumbnail: '100% 46%' };
const focus: Artwork = { src: focusArt, alt: 'Pip writing at a desk beside a timer', position: 'center 46%' };
const capture: Artwork = { src: captureArt, alt: 'Pip folding a paper plane over an open notebook', position: 'center 46%' };

export const TOUR_CHAPTERS: Chapter[] = [
  { label: 'Welcome', title: 'Ready for takeoff?', body: "I'm Pip. Come see how to catch a thought, start a goal, and find a little quiet.", artwork: flight },
  { target: 'today', label: 'Today', title: 'Start with one thing', body: 'Check your daily progress, then pick the next small goal. Focus mode gives you a timer and somewhere to park stray thoughts.', artwork: focus },
  { target: 'capture', label: 'Capture', title: 'Catch a thought before it flies', body: 'Type a goal or switch to Note. Add #tags as you write. Notes wait in your inbox until you feel like sorting them.', artwork: capture },
  { target: 'boosters', label: 'Boosters', title: 'A little help getting unstuck', body: 'Work beside Pip, do a sixty-second brain dump, or let the wheel choose a goal when deciding feels hard.', artwork: flight },
  { target: 'health', label: 'Health', title: 'Check in with yourself', body: 'Log water, sleep, movement or daylight. Save just what you know, or use Quick log to add one thing in a tap.', artwork: { src: wellbeingArt, alt: 'Pip sipping water on a bench in a meadow', position: 'center 49%' } },
  { target: 'week', label: 'Your week', title: 'See the days you showed up', body: "Tap a date in the week strip to see that day's activity. The calendar and charts use your own entries, including rest days.", artwork: { src: mapArt, alt: 'A painted map with a dotted flight path', position: '65% 50%' } },
  { target: 'list', label: 'Goals and notes', title: 'Find what you put down', body: 'Search by name or tag. Open a goal to break it into smaller steps, change its date, or mark it done.', artwork: capture },
  { target: 'relax', label: 'Relax', title: 'Put on something quiet', body: 'Open Relax for music grouped by Focus, Calm and Sleep. Set a timer if you want the sound to stop on its own.', artwork: { src: quietArt, alt: 'Pip resting in an armchair with headphones on', position: 'center 50%' } },
  { label: 'Landing', title: "You're ready to go", body: "You don't have to use everything today. Add one goal, start a timer, or come back to this guide when you need it.", artwork: { src: restArt, alt: 'Pip sitting quietly on a cushion beside a mug', position: 'center 85%' } },
];

const lastIndex = TOUR_CHAPTERS.length - 1;
const stopCount = lastIndex - 1;

type Rect = { x: number; y: number; width: number; height: number };
type Geometry = { width: number; height: number; cardWidth: number; cardHeight: number; spot: Rect | null };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

function cardPosition({ width, height, cardWidth, cardHeight, spot }: Geometry, targeted: boolean): CSSProperties {
  const edge = width < 640 ? 12 : 22;
  const gap = 16;
  const centered = (width - cardWidth) / 2;
  const bottom = height - cardHeight - edge;
  if (!targeted) return { left: centered, top: Math.max(edge, (height - cardHeight) / 2) };
  if (!spot) return { left: centered, top: Math.max(edge, bottom) };

  const right = spot.x + spot.width + gap;
  const left = spot.x - gap - cardWidth;
  const middle = clamp(spot.y + (spot.height - cardHeight) / 2, edge, bottom);
  if (width >= 640 && right + cardWidth <= width - edge) return { left: right, top: middle };
  if (width >= 640 && left >= edge) return { left, top: middle };

  const adjacent = clamp(spot.x + (spot.width - cardWidth) / 2, edge, width - cardWidth - edge);
  if (spot.y + spot.height + gap <= bottom) return { left: adjacent, top: spot.y + spot.height + gap };
  if (spot.y - gap - cardHeight >= edge) return { left: adjacent, top: spot.y - gap - cardHeight };
  return { left: centered, top: Math.max(edge, bottom) };
}

export function Tour({ stepIndex, onStep, onClose, onTryFocus, focusLabel, quiet }: {
  stepIndex: number;
  onStep: (index: number) => void;
  onClose: () => void;
  onTryFocus: () => void;
  focusLabel: string;
  quiet: boolean;
}) {
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const lastStep = useRef(stepIndex);
  if (lastStep.current !== stepIndex) {
    setDirection(stepIndex > lastStep.current ? 1 : -1);
    lastStep.current = stepIndex;
  }
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const systemReduced = useReducedMotion();
  const still = quiet || !!systemReduced;
  const step = TOUR_CHAPTERS[stepIndex];
  const isWelcome = stepIndex === 0;
  const isLast = stepIndex === lastIndex;
  const positioned = geometry !== null;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  useLayoutEffect(() => {
    if (positioned && (stepIndex === 0 || document.activeElement === dialogRef.current || !dialogRef.current?.contains(document.activeElement))) {
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [positioned, stepIndex]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const card = cardRef.current;
    if (!dialog || !card) return;
    const target = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    let frame = 0;

    function measure() {
      const width = dialog!.clientWidth;
      const height = dialog!.clientHeight;
      const box = target?.getBoundingClientRect();
      let spot: Rect | null = null;
      if (box && box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < height) {
        const x = Math.max(1, box.left - 7);
        const y = Math.max(1, box.top - 7);
        const right = Math.min(width - 1, box.right + 7);
        const bottom = Math.min(height - 1, box.bottom + 7);
        if (right > x && bottom > y) spot = { x, y, width: right - x, height: bottom - y };
      }
      setGeometry({ width, height, cardWidth: card!.offsetWidth, cardHeight: card!.offsetHeight, spot });
    }

    const queueMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    // The dock stays in place, while the other stops scroll clear of the sheet.
    if (target && step.target !== 'relax') {
      const box = target.getBoundingClientRect();
      const beside = Math.max(box.left, dialog.clientWidth - box.right) >= card.offsetWidth + 44;
      const available = dialog.clientHeight - (beside ? 22 : card.offsetHeight + 28);
      const top = Math.max(64, (available - box.height) / 2);
      window.scrollTo({ top: Math.max(0, window.scrollY + box.top - top), behavior: 'instant' });
    }
    measure();
    queueMeasure();

    window.addEventListener('scroll', queueMeasure, { passive: true });
    window.addEventListener('resize', queueMeasure);
    const observer = new ResizeObserver(queueMeasure);
    observer.observe(card);
    if (target) observer.observe(target);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queueMeasure);
      window.removeEventListener('resize', queueMeasure);
      observer.disconnect();
    };
  }, [step.target, stepIndex]);

  const spot = geometry?.spot;
  const position = geometry ? cardPosition(geometry, !!step.target) : { visibility: 'hidden' as const };

  return (
    <dialog ref={dialogRef} className="pip-tour" aria-labelledby={`${id}-heading`} aria-describedby={`${id}-description`}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === 'ArrowRight' && !isLast) { event.preventDefault(); onStep(stepIndex + 1); }
        else if (event.key === 'ArrowLeft' && !isWelcome) { event.preventDefault(); onStep(stepIndex - 1); }
      }}>
      <svg className="pip-tour-scrim" width="100%" height="100%" aria-hidden="true">
        <defs>
          <mask id={`${id}-spotlight`}>
            <rect width="100%" height="100%" fill="white" />
            {spot && <rect x={spot.x} y={spot.y} width={spot.width} height={spot.height} rx={13} fill="black" />}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(20, 21, 22, .60)" mask={`url(#${id}-spotlight)`} />
        {spot && <rect x={spot.x} y={spot.y} width={spot.width} height={spot.height} rx={13} fill="none" stroke="#ffb586" strokeWidth="1.5" />}
      </svg>

      <motion.div ref={cardRef} style={position} className="pip-tour-card sheet"
        initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <header className="pip-tour-top">
          <span><Compass size={15} aria-hidden /> Pip's field guide</span>
          <button ref={closeRef} type="button" aria-label="Close guided tour" onClick={onClose}><X size={18} aria-hidden /></button>
        </header>

        <div className="pip-tour-scene">
          <AnimatePresence initial={false}>
            <motion.img key={stepIndex} src={step.artwork.src} alt={step.artwork.alt}
              style={{ objectPosition: step.artwork.position }}
              initial={still ? false : { opacity: 0, x: 18 * direction, scale: 1.03 }} animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }} />
          </AnimatePresence>
        </div>

        <div className="pip-tour-copy" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={stepIndex} initial={still ? false : { opacity: 0, x: 10 * direction }} animate={{ opacity: 1, x: 0 }}
              exit={still ? undefined : { opacity: 0, x: -8 * direction, transition: { duration: 0.12 } }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
              <p className="pip-tour-chapter">{isWelcome ? `${stopCount} stops / about two minutes` : isLast ? 'Tour complete' : `${String(stepIndex).padStart(2, '0')} / ${stopCount}  ${step.label}`}</p>
              <h2 id={`${id}-heading`}>{step.title}</h2>
              <p id={`${id}-description`}>{step.body}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="pip-tour-footer">
          <div className="pip-tour-progress" aria-hidden="true">
            <motion.span initial={false} animate={{ width: `${(stepIndex / lastIndex) * 100}%` }}
              transition={still ? { duration: 0 } : { type: 'spring', duration: 0.35, bounce: 0 }} />
          </div>
          <div className="pip-tour-actions">
            {isWelcome ? <button type="button" className="pip-tour-secondary" onClick={onClose}>Maybe later</button> : (
              <button type="button" className="pip-tour-secondary" onClick={() => onStep(stepIndex - 1)}><ArrowLeft size={15} aria-hidden /> Back</button>
            )}
            {isLast ? (
              <div className="pip-tour-last-actions">
                <button type="button" className="pip-tour-secondary" onClick={onTryFocus}>{focusLabel}</button>
                <button type="button" className="pip-tour-primary" onClick={onClose}>Finish</button>
              </div>
            ) : (
              <motion.button type="button" whileTap={still ? undefined : PRESS} className="pip-tour-primary" onClick={() => onStep(stepIndex + 1)}>
                {isWelcome ? 'Show me around' : 'Next'} <ArrowRight size={15} aria-hidden />
              </motion.button>
            )}
          </div>
        </footer>
      </motion.div>
    </dialog>
  );
}

export function GuidePage({ onStart }: { onStart: (step: number) => void }) {
  const still = !!useReducedMotion();
  const title = ['A little tour', 'of flow.'];

  return (
    <section className={`pip-guide ${still ? 'is-still' : ''}`} aria-labelledby="guide-title">
      {/* Cover: the plane glides in along its contrail while the headline rises line by line. */}
      <motion.div className="pip-guide-cover" initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <motion.img src={flightArt} alt={flight.alt} className="pip-guide-flight"
          initial={still ? false : { x: '8%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
        <div className="pip-guide-intro">
          <motion.p className="pip-guide-kicker" initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}>
            <Compass size={17} aria-hidden /> Pip's field guide
          </motion.p>
          <h1 id="guide-title" aria-label="A little tour of flow.">
            {title.map((line, i) => (
              <span key={line} className="pip-guide-line" aria-hidden>
                <motion.span className="pip-guide-line-inner block" initial={still ? false : { y: '108%' }} animate={{ y: 0 }}
                  transition={{ duration: 0.7, delay: 0.2 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.42, ease: 'easeOut' }}>
            See where to catch a thought, pick one thing to do, and make room for a break.
          </motion.p>
          <motion.div className="pip-guide-start" initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.52, ease: 'easeOut' }}>
            <motion.button id="guide-start" type="button" className="pip-tour-primary" whileTap={still ? undefined : PRESS} onClick={() => onStart(0)}>
              Start the tour <ArrowRight size={16} className="pip-guide-start-arrow" aria-hidden />
            </motion.button>
            <span>{stopCount} stops / about two minutes</span>
          </motion.div>
        </div>
      </motion.div>

      {/* Itinerary: heading first, then the stops cascade in top to bottom like a departures board. */}
      <div className="pip-guide-route">
        <motion.div className="pip-guide-route-intro" initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          <p className="pip-guide-kicker">The itinerary</p>
          <h2>One stop at a time.</h2>
          <p>Start from takeoff or jump straight to the part you need.</p>
          <motion.img src={mapArt} alt="Pip's illustrated flight map" loading="lazy" className="pip-guide-map"
            initial={still ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.5, ease: 'easeOut' }} />
        </motion.div>
        <ol className="pip-guide-stops">
          {TOUR_CHAPTERS.slice(1, lastIndex).map((stop, index) => (
            <motion.li key={stop.target} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.45 + index * 0.055, ease: [0.22, 1, 0.36, 1] }}>
              <button type="button" onClick={() => onStart(index + 1)} aria-label={`Tour stop ${index + 1}: ${stop.label}`}>
                <span className="pip-guide-index mono">{String(index + 1).padStart(2, '0')}</span>
                <span className="pip-guide-thumb">
                  <img src={stop.artwork.src} alt="" style={{ objectPosition: stop.artwork.thumbnail ?? stop.artwork.position }} loading="lazy" />
                </span>
                <span className="pip-guide-stop-name"><strong>{stop.label}</strong><span>{stop.title}</span></span>
                <ChevronRight size={17} className="pip-guide-chevron" aria-hidden />
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
