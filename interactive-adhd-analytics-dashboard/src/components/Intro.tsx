import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plane } from 'lucide-react';
import flight from '../assets/images/hero-plane.jpg';
import desk from '../assets/images/pip-focus.webp';
import calm from '../assets/images/pip-quiet.webp';
import './intro.css';
import { useT } from '../lib/i18n';

const EASE = [0.22, 1, 0.36, 1] as const;
const CARDS = [
  { src: flight, className: 'intro-card-a', position: '92% 45%' },
  { src: desk, className: 'intro-card-b', position: 'center 46%' },
  { src: calm, className: 'intro-card-c', position: 'center 50%' },
];

/**
 * A two-and-a-half second opening: three postcards fly in along a contrail, the wordmark
 * rises, then the whole layer lifts to reveal the app. Click, tap or any key skips it.
 * With reduced motion the cards simply appear and the layer fades after a moment.
 */
export function Intro({ onDone, quiet }: { onDone: () => void; quiet: boolean }) {
  const reduced = !!useReducedMotion();
  const still = quiet || reduced;
  const tr = useT();

  useEffect(() => {
    const t = window.setTimeout(onDone, still ? 900 : 2700);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onDone();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone, still]);

  return (
    <motion.div
      className="intro"
      role="dialog"
      aria-label="flow. is starting"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.42, ease: 'easeInOut' } }}
      onClick={onDone}
    >
      <div className="intro-sky" aria-hidden />
      <svg className="intro-path" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden>
        <motion.path
          d="M -40 310 C 220 90, 520 380, 760 200 S 1080 60, 1250 160"
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="2"
          strokeDasharray="5 11"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: still ? 0.6 : 0.9 }}
          transition={{ duration: still ? 0 : 1.6, ease: EASE }}
        />
      </svg>
      <motion.div
        className="intro-plane"
        aria-hidden
        initial={still ? { x: '45vw', y: -20, opacity: 0.7, rotate: 0 } : { x: '-14vw', y: 40, opacity: 0, rotate: 8 }}
        animate={still ? { x: '45vw', y: -20, opacity: 0.7, rotate: 0 } : { x: ['-14vw', '22vw', '66vw', '112vw'], y: [40, -50, -10, 30], opacity: [0, 1, 1, 0], rotate: [8, -4, -4, 8] }}
        transition={still ? { duration: 0 } : { duration: 2.3, ease: 'easeInOut', times: [0, 0.32, 0.72, 1] }}
      >
        <Plane size={26} strokeWidth={2} />
      </motion.div>

      <div className="intro-cards" aria-hidden>
        {CARDS.map((c, i) => (
          <motion.img
            key={c.className}
            src={c.src}
            alt=""
            className={`intro-card ${c.className}`}
            style={{ objectPosition: c.position }}
            initial={still ? false : { y: 110, opacity: 0, rotate: 16, scale: 0.78 }}
            animate={{ y: 0, opacity: 1, rotate: [-9, 0, 9][i], scale: 1 }}
            transition={still ? { duration: 0 } : { duration: 0.95, delay: 0.12 + i * 0.14, ease: EASE }}
          />
        ))}
      </div>

      <div className="intro-word">
        <h1 className="display intro-title">
          <span className="intro-mask">
            <motion.span
              className="block"
              initial={still ? false : { y: '108%' }}
              animate={{ y: 0 }}
              transition={still ? { duration: 0 } : { duration: 0.85, delay: 0.55, ease: EASE }}
            >
              flow<span className="text-[var(--accent)]">.</span>
            </motion.span>
          </span>
        </h1>
        <motion.p
          className="intro-tag"
          initial={still ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={still ? { duration: 0 } : { duration: 0.6, delay: 1, ease: 'easeOut' }}
        >
          {tr.inTagline}
        </motion.p>
      </div>

      <p className="intro-hint">{tr.inTap}</p>
      <button
        type="button"
        className="intro-skip"
        onClick={e => {
          e.stopPropagation();
          onDone();
        }}
      >
        {tr.inSkip}
      </button>
    </motion.div>
  );
}
