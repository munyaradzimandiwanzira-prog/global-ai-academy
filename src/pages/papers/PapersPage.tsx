import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DecodeText, HudFrame, PaperThumb, Stars, authorLine, prettyDay, usePapers } from '@/features/papers/parts';
import { PAPER_TOPICS, TOPIC_LABEL, type PaperCard } from '@shared/papers';
import { cn } from '@/lib/utils';

function Card({ p }: { p: PaperCard }) {
  return (
    <li>
      <Link to={`/papers/${p.id}`} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-3 transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
        <PaperThumb paper={p} showTitle={false} />
        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-teal-600 dark:text-teal-400">{TOPIC_LABEL[p.topic]} · {prettyDay(p.day)}</p>
          <h2 className="mt-2 font-display text-lg font-bold leading-snug group-hover:underline">{p.title}</h2>
          <p className="mt-1 text-sm text-muted-fg">{authorLine(p.authors)}</p>
          <p className="mt-3 flex-1 text-[15px] text-fg/80">{p.oneLiner}</p>
          <div className="mt-4 flex items-center justify-between">
            <Stars value={p.stars} size={16} className="text-fg" />
            <span className="font-mono text-xs text-muted-fg">{p.stars.toFixed(1)} / 5</span>
          </div>
        </div>
      </Link>
    </li>
  );
}

export default function PapersPage() {
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') === 'top' ? 'top' : 'new';
  const topic = (PAPER_TOPICS as readonly string[]).includes(params.get('topic') ?? '') ? params.get('topic')! : '';
  const [page, setPage] = useState(0);
  const { data, isLoading, isError } = usePapers(sort, topic, page);
  useEffect(() => setPage(0), [sort, topic]);
  useEffect(() => { document.title = 'Research papers, decoded | Skuru Learning'; return () => { document.title = 'Global AI Academy'; }; }, []);
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#07090D] py-16 text-[#F5F0E6] md:py-24">
        <HudFrame />
        <div className="container">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">Papers of the day // reviewed by Zuva</p>
          <DecodeText as="h1" text="RESEARCH, DECODED." className="mt-5 block font-display text-4xl font-extrabold leading-none tracking-tight md:text-7xl" />
          <p className="mt-6 max-w-2xl text-lg text-white/80">
            Every morning Zuva, Skuru's AI tutor, reads the newest papers in AI engineering, machine learning, computer vision and algorithms,
            rates them out of five, and explains each one the Skuru way: plain words, an analogy, how it works, something to try, and a quiz.
          </p>
        </div>
      </section>

      <div className="container py-10">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort and filter">
          {(['new', 'top'] as const).map((s) => (
            <button key={s} onClick={() => set('sort', s === 'new' ? '' : s)} aria-pressed={sort === s}
              className={cn('rounded-full border px-4 py-1.5 text-sm font-semibold', sort === s ? 'border-ink bg-ink text-white dark:border-gold dark:bg-gold dark:text-night' : 'border-border hover:bg-muted')}>
              {s === 'new' ? 'Newest' : 'Top rated'}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="text-muted-fg">Topic</span>
            <select value={topic} onChange={(e) => set('topic', e.target.value)} className="rounded-lg border border-border bg-card px-3 py-1.5">
              <option value="">All topics</option>
              {PAPER_TOPICS.map((t) => <option key={t} value={t}>{TOPIC_LABEL[t]}</option>)}
            </select>
          </label>
        </div>

        {isLoading && <p className="mt-10 text-muted-fg">Loading papers…</p>}
        {isError && <p className="mt-10 text-red-600">Papers could not load. Try again in a moment.</p>}
        {data && !data.items.length && (
          <p className="mt-10 max-w-xl text-muted-fg">{topic ? 'No reviewed papers on this topic yet.' : 'The first papers arrive with the next morning review. Check back tomorrow.'}</p>
        )}
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((p) => <Card key={p.id} p={p} />)}
        </ul>
        <div className="mt-10 flex justify-between">
          <button disabled={page === 0} onClick={() => setPage((n) => n - 1)} className="text-sm font-semibold text-teal-600 disabled:invisible">← Newer</button>
          <button disabled={!data?.more} onClick={() => setPage((n) => n + 1)} className="text-sm font-semibold text-teal-600 disabled:invisible">Older →</button>
        </div>
        <p className="mt-10 max-w-3xl text-sm text-muted-fg">
          Ratings and breakdowns are written by Zuva, an AI, and can be wrong. Most papers here are preprints that have not been peer-reviewed.
          Always read the original on arXiv before you rely on a result.
        </p>
      </div>
    </div>
  );
}
