import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Quote as QuoteIcon } from 'lucide-react';
import { QUOTES } from '../lib/quotes';
import { SPRING } from './Motion';

export function QuoteCard() {
  const [i, setI] = useState(() => Math.floor(Date.now() / 86_400_000) % QUOTES.length);
  const quote = QUOTES[i];

  return (
    <section className="card focus-scene p-5 sm:p-6" aria-label="Daily fuel">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow !text-[var(--accent)]">Daily fuel</p>
        <button type="button" aria-label="Another quote" title="Another quote"
          onClick={() => setI(p => (p + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--ink2)] transition-colors hover:text-[var(--accent)] cursor-pointer">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <AnimatePresence mode="wait">
        <motion.blockquote key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}
          className="mt-3 flex gap-3">
          <QuoteIcon className="mt-1 h-5 w-5 shrink-0 text-[var(--accent)]/60" />
          <div>
            <p className="text-[18px] font-semibold leading-relaxed tracking-tight text-[var(--ink)] sm:text-[21px]">{quote.text}</p>
            <footer className="mono mt-2 text-xs font-bold text-[var(--ink3)]">— {quote.author}</footer>
          </div>
        </motion.blockquote>
      </AnimatePresence>
    </section>
  );
}
