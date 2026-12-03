import { useEffect, useRef, type ReactNode } from 'react';

/** A quiet paper grain and one soft sky wash behind the hero. Nothing moves. */
export function SkyBackdrop() {
  return (
    <>
      <div className="grain" aria-hidden />
      <div className="sky-wash" aria-hidden />
    </>
  );
}

/** Reveals children with a soft rise the first time they scroll into view. */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { el.classList.add('in'); return; }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}
