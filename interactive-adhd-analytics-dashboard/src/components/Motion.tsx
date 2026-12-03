import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useSpring } from 'framer-motion';

/**
 * Motion tokens, after Apple's model: think in response (seconds) and bounce, not stiffness.
 * - SPRING: critically damped. Use for anything that appears, moves or resizes on its own.
 * - MOMENTUM: slight bounce. Only after a gesture that carried velocity (a flick, a drop).
 * - SHEET: Apple's drawer values (damping 0.8, response 0.3).
 */
export const SPRING = { type: 'spring', duration: 0.38, bounce: 0 } as const;
export const SOFT_SPRING = { type: 'spring', duration: 0.5, bounce: 0 } as const;
export const MOMENTUM = { type: 'spring', duration: 0.4, bounce: 0.2 } as const;
export const SHEET = { type: 'spring', duration: 0.34, bounce: 0.12 } as const;
/** Exits run at ~75% of the entrance so leaving never makes people wait. */
export const EXIT = { duration: 0.18, ease: [0.55, 0, 1, 0.45] as const };
/** Press feedback: instant, on pointer-down. */
export const PRESS = { scale: 0.975 } as const;

/** Smoothly animates between numeric values using a spring curve. */
export function AnimatedNumber({ value, decimals = 0, suffix = '', prefix = '' }: {
  value: number; decimals?: number; suffix?: string; prefix?: string;
}) {
  const spring = useSpring(value, { stiffness: 150, damping: 22, mass: 0.6 });
  const [shown, setShown] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return spring.on('change', v => setShown(v));
  }, [spring]);

  const formatted = decimals > 0 ? shown.toFixed(decimals) : String(Math.round(shown));
  return <>{prefix}{formatted}{suffix}</>;
}

export interface RewardPop {
  id: string;
  label: string;
  color?: string;
}

/** Floating dopamine badges that rise softly when you complete a goal, anchor, or focus block. */
export function FloatingRewards({ rewards }: { rewards: RewardPop[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-1.5">
      <AnimatePresence>
        {rewards.map(r => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 24, scale: 0.72 }}
            animate={{ opacity: 1, y: -12, scale: 1 }}
            exit={{ opacity: 0, y: -44, scale: 0.9 }}
            transition={SPRING}
            className="rounded-full px-4 py-1.5 text-sm font-semibold text-white"
            style={{ background: r.color ?? 'var(--accent)' }}
          >
            {r.label}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Web Speech API voice capture hook ---------- */
interface SpeechRecEvent {
  results: ArrayLike<{ 0: { transcript: string }; isFinal?: boolean }>;
}
interface SpeechRecErrorEvent { error: string }
interface SpeechRec {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: ((e: SpeechRecErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecCtor = new () => SpeechRec;

function getSpeechCtor(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoiceCapture(onTranscript: (text: string) => void, onError?: (msg: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supported = typeof window !== 'undefined' && window.isSecureContext && getSpeechCtor() !== null;
  const recRef = useRef<SpeechRec | null>(null);
  const wantRef = useRef(false);
  const retryRef = useRef<number | null>(null);
  const cbRef = useRef(onTranscript);
  cbRef.current = onTranscript;
  const errRef = useRef(onError);
  errRef.current = onError;

  const fail = (msg: string) => { setError(msg); errRef.current?.(msg); };

  const stopAll = () => {
    wantRef.current = false;
    if (retryRef.current !== null) { clearTimeout(retryRef.current); retryRef.current = null; }
    try { recRef.current?.stop(); } catch { /* ignore */ }
    recRef.current = null;
    setListening(false);
  };

  useEffect(() => stopAll, []);

  const toggle = () => {
    setError(null);
    if (listening) { stopAll(); return; }
    const Ctor = getSpeechCtor();
    if (!Ctor) { fail('Voice input needs Chrome, Edge or Samsung Internet.'); return; }
    if (!window.isSecureContext) { fail('Microphone needs a secure (https) connection.'); return; }
    wantRef.current = true;
    const spinUp = (lang: string) => {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        let joined = '';
        for (let i = 0; i < ev.results.length; i++) joined += ev.results[i][0]?.transcript ?? '';
        if (joined.trim()) cbRef.current(joined.trim());
      };
      rec.onerror = (ev) => {
        const code = ev.error;
        if (code === 'no-speech' || code === 'aborted') return;
        if (code === 'language-not-supported') {
          try { rec.lang = 'en-US'; rec.start(); return; } catch { /* fall through */ }
        }
        wantRef.current = false;
        setListening(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') fail('Mic permission blocked — allow microphone for this site, then tap again.');
        else if (code === 'network') fail('Speech-to-text needs a network connection.');
        else if (code !== 'language-not-supported') fail('Could not start speech recognition. Try again.');
      };
      rec.onend = () => {
        if (!wantRef.current) { setListening(false); return; }
        if (retryRef.current !== null) clearTimeout(retryRef.current);
        retryRef.current = window.setTimeout(() => {
          retryRef.current = null;
          if (!wantRef.current) return;
          try { rec.start(); } catch { setListening(false); }
        }, 250);
      };
      recRef.current = rec;
      rec.start();
      setListening(true);
    };
    const nav = typeof navigator !== 'undefined' ? navigator.language : '';
    spinUp(nav && !nav.startsWith('en') ? nav : 'en-US');
  };

  return { listening, supported, error, toggle };
}
