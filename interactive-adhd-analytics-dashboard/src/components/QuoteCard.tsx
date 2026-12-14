import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Quote as QuoteIcon } from 'lucide-react';
import { QUOTES, type QuoteVibe } from '../lib/quotes';
import { SPRING } from './Motion';
import { useT, translateQuote } from '../lib/i18n';

export function QuoteCard({ vibe = 'all' }: { vibe?: 'all' | QuoteVibe }) {
  const pool = useMemo(() => (vibe === 'all' ? QUOTES : QUOTES.filter(q => q.vibe === vibe)), [vibe]);
  const tr = useT();
  const [i, setI] = useState(() => Math.floor(Date.now() / 86_400_000) % pool.length);
  const quote = pool[i % pool.length];

  return (
    <section className="card focus-scene p-5 sm:p-6" aria-label={tr.arDailyFuel}>
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow !text-[var(--accent)]">{tr.qcFuel}</p>
        <button type="button" aria-label={tr.arAnotherQuote} title={tr.qcAnother}
          onClick={() => setI(p => (p + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--ink2)] transition-colors hover:text-[var(--accent)] cursor-pointer">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <AnimatePresence mode="wait">
        <motion.blockquote key={i + vibe} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}
          className="mt-3 flex gap-3">
          <QuoteIcon className="mt-1 h-5 w-5 shrink-0 text-[var(--accent)]/60" />
          <div>
            <p className="text-[18px] font-semibold leading-relaxed tracking-tight text-[var(--ink)] sm:text-[21px]">{translateQuote(tr, quote.text)}</p>
            <footer className="mono mt-2 text-xs font-bold text-[var(--ink3)]">&mdash; {quote.author}</footer>
          </div>
        </motion.blockquote>
      </AnimatePresence>
    </section>
  );
}
