import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useMotionValue, type PanInfo } from 'framer-motion';
import { EXIT, SHEET } from './Motion';

/**
 * Apple-style sheet, translated for the web.
 *
 * - Enters with a critically-damped spring (no overshoot: it merely appeared).
 * - On touch it follows the finger 1:1 and respects the grab offset.
 * - On release it projects momentum: a fast flick dismisses even from a short drag.
 * - A slow drag that doesn't cross the threshold springs back WITH its release velocity,
 *   so there is no seam between dragging and animating.
 * - Input is never locked during the transition; you can grab it again mid-flight.
 * - Exits run faster than entrances.
 */
export function Sheet({ open, onClose, children, label, maxWidth = 'max-w-lg', center = true }: {
  open: boolean; onClose: () => void; children: ReactNode; label: string; maxWidth?: string; center?: boolean;
}) {
  const y = useMotionValue(0);
  const controls = useAnimationControls();
  const dragging = useRef(false);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  // Entrance: one critically-damped spring, started once when the sheet mounts.
  useEffect(() => {
    if (!open) return;
    dragging.current = false;
    void controls.start({ y: 0, opacity: 1, transition: SHEET });
  }, [open, controls]);

  // Momentum projection: where would the sheet come to rest if we let it slide?
  const project = (velocity: number, deceleration = 0.998) => (velocity / 1000) * deceleration / (1 - deceleration);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    dragging.current = false;
    const projected = info.offset.y + project(info.velocity.y);
    const threshold = 140;
    if (projected > threshold || info.velocity.y > 900) {
      // Dismiss, continuing at the finger's velocity.
      void controls.start({ y: '110%', transition: { type: 'spring', duration: 0.32, bounce: 0, velocity: info.velocity.y } }).then(onClose);
    } else {
      // Spring back, inheriting release velocity so it never "brick-walls".
      void controls.start({ y: 0, transition: { type: 'spring', duration: 0.36, bounce: 0.15, velocity: info.velocity.y } });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="scrim"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }} transition={{ duration: 0.2 }}
          className={`fixed inset-0 z-50 flex ${center ? 'items-end sm:items-center' : 'items-end'} justify-center bg-[rgba(34,27,22,0.42)] p-0 sm:p-6`}
          onClick={onClose}
          role="dialog" aria-modal="true" aria-label={label}
        >
          <motion.div
            key="sheet"
            style={{ y }}
            initial={{ y: 40, opacity: 0 }}
            animate={controls}
            exit={{ y: 24, opacity: 0, transition: EXIT }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.9 }}
            dragMomentum={false}
            onDragStart={() => { dragging.current = true; }}
            onDragEnd={onDragEnd}
            onClick={e => e.stopPropagation()}
            className={`sheet w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-t-[22px] sm:rounded-[20px] touch-pan-x`}
          >
            {/* Grabber: visible on touch widths, a quiet affordance on desktop */}
            <div className="sticky top-0 z-10 flex justify-center pt-2.5 pb-1 bg-[var(--surface)]/90 backdrop-blur-sm sm:hidden">
              <span className="h-1.5 w-10 rounded-full bg-[var(--surface3)]" />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
