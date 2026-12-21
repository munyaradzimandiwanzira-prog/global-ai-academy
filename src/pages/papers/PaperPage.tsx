import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { compressToEncodedURIComponent } from 'lz-string';
import { ExternalLink, ArrowRight } from '@/components/icons';
import { ButtonLink, buttonClass } from '@/components/ui';
import { getCatalogTrack } from '@/lib/catalog';
import { DecodeText, HudFrame, PaperThumb, Stars, authorLine, prettyDay, usePaper } from '@/features/papers/parts';
import { RUBRIC, TOPIC_LABEL, absUrl, pdfUrl, type PaperReview } from '@shared/papers';
import { cn } from '@/lib/utils';
import NotFound from '../NotFound';

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-10" aria-labelledby={`s-${n}`}>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-700 dark:text-gold">{n}</p>
      <h2 id={`s-${n}`} className="mt-2 font-display text-2xl font-bold md:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Quiz({ quiz }: { quiz: PaperReview['quiz'] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const right = quiz.filter((q, i) => picked[i] === q.answer).length;
  const done = Object.keys(picked).length === quiz.length;
  return (
    <div className="space-y-6">
      {quiz.map((q, i) => (
        <fieldset key={i} className="rounded-2xl border border-border bg-card p-5">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="font-semibold">{i + 1}. {q.q}</p>
          <div className="mt-3 grid gap-2">
            {q.options.map((o, k) => {
              const chosen = picked[i] === k;
              const show = picked[i] !== undefined;
              return (
                <button key={k} type="button" disabled={show} onClick={() => setPicked((p) => ({ ...p, [i]: k }))}
                  className={cn('rounded-xl border px-4 py-2.5 text-left text-[15px] transition',
                    !show && 'border-border hover:border-gold hover:bg-gold-100/40 dark:hover:bg-gold/10',
                    show && k === q.answer && 'border-teal-600 bg-teal-100 text-night dark:bg-teal/20 dark:text-sand',
                    show && chosen && k !== q.answer && 'border-red-500 bg-red-50 text-night dark:bg-red-500/15 dark:text-sand',
                    show && !chosen && k !== q.answer && 'border-border opacity-60')}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked[i] !== undefined && <p className="mt-3 text-sm text-fg/80" role="status"><strong>{picked[i] === q.answer ? 'Right.' : 'Not quite.'}</strong> {q.why}</p>}
        </fieldset>
      ))}
      {done && <p className="font-display text-xl font-bold" role="status">You got {right} of {quiz.length}.</p>}
    </div>
  );
}

export default function PaperPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError } = usePaper(id);
  const p = data?.paper;
  useEffect(() => {
    if (p) document.title = `${p.title} | Papers of the day | Skuru Learning`;
    return () => { document.title = 'Global AI Academy'; };
  }, [p]);
  if (isLoading) return <div className="container py-24 text-muted-fg">Loading the breakdown…</div>;
  if (isError || !p) return <NotFound />;
  const r = p.review;
  const tracks = r.prerequisites.map((t) => getCatalogTrack(t)).filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <article>
      <header className="relative isolate overflow-hidden bg-[#07090D] py-14 text-[#F5F0E6] md:py-20">
        <HudFrame />
        <div className="container grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">
              <Link to="/papers" className="hover:underline">Papers of the day</Link> // {prettyDay(p.day)} // arXiv {p.id}
            </p>
            <DecodeText as="h1" text={p.title} className="mt-5 block font-display text-3xl font-extrabold uppercase leading-[1.05] tracking-tight md:text-5xl" />
            <p className="mt-4 text-sm text-white/60">{authorLine(p.authors)}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Stars value={p.stars} size={24} className="text-white" />
              <span className="font-mono text-sm text-[#D4A64A]">{p.stars.toFixed(1)} / 5</span>
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-white/45">· {TOPIC_LABEL[p.topic]} · {p.level}</span>
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85">{r.oneLiner}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={absUrl(p.id)} target="_blank" rel="noopener noreferrer" className={buttonClass({ color: 'accent', size: 'lg' })}>Read on arXiv <ExternalLink /></a>
              <a href={pdfUrl(p.id)} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'outlined', color: 'light', size: 'lg' })}>PDF</a>
            </div>
          </div>
          <PaperThumb paper={p} className="shadow-2xl" />
        </div>
      </header>

      <div className="container max-w-4xl py-6">
        <Section n="01 // Zuva's rating" title={`${p.stars.toFixed(1)} out of 5`}>
          <p className="text-lg">{r.verdict}</p>
          <dl className="mt-6 space-y-4">
            {RUBRIC.map((k) => {
              const s = r.scores[k.key];
              return (
                <div key={k.key} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
                  <dt className="font-semibold">{k.label} <span className="block text-xs font-normal text-muted-fg">{k.help}</span></dt>
                  <dd>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 rounded-full bg-muted" role="img" aria-label={`${s.score} out of 5`}>
                        <div className="h-2 rounded-full bg-gold" style={{ width: `${s.score * 20}%` }} />
                      </div>
                      <span className="w-8 font-mono text-sm tabular">{s.score}/5</span>
                    </div>
                    <p className="mt-1 text-sm text-fg/75">{s.why}</p>
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-6 text-sm text-muted-fg">
            Zuva read {p.depth === 'full_text' ? 'the full text' : 'only the abstract'} of this paper. Ratings come from an AI and can be wrong.
          </p>
        </Section>

        <Section n="02 // In plain words" title="What the paper does">
          <div className="space-y-4 text-[17px] leading-relaxed">{r.summary.map((s, i) => <p key={i}>{s}</p>)}</div>
        </Section>

        <Section n="03 // Think of it like this" title="An everyday picture">
          <blockquote className="border-l-4 border-gold pl-5 text-[17px] italic leading-relaxed">{r.analogy}</blockquote>
        </Section>

        <Section n="04 // Key ideas" title="What to remember">
          <ul className="space-y-3">
            {r.keyIdeas.map((k) => <li key={k} className="flex gap-3 text-[17px]"><span aria-hidden="true" className="mt-3 h-px w-5 shrink-0 bg-gold" />{k}</li>)}
          </ul>
        </Section>

        <Section n="05 // How it works" title="Step by step">
          <ol className="space-y-5">
            {r.howItWorks.map((s, i) => (
              <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span className="font-mono text-2xl font-bold text-gold-700 dark:text-gold">{String(i + 1).padStart(2, '0')}</span>
                <div><p className="font-semibold">{s.step}</p><p className="mt-1 text-fg/80">{s.detail}</p></div>
              </li>
            ))}
          </ol>
        </Section>

        <Section n="06 // Why it matters" title="For engineers building real systems">
          <p className="text-[17px] leading-relaxed">{r.whyItMatters}</p>
        </Section>

        <Section n="07 // Try it" title="Hands-on">
          <p className="text-[17px]">{r.tryIt.task}</p>
          {r.tryIt.code && (
            <>
              <pre className="mt-5 overflow-x-auto rounded-2xl bg-night p-5 font-mono text-[13px] leading-6 text-sand"><code>{r.tryIt.code}</code></pre>
              <ButtonLink to={`/playground?lang=python#code=${compressToEncodedURIComponent(r.tryIt.code)}`} color="action" size="md" className="mt-4" endIcon={<ArrowRight />}>Run it in the playground</ButtonLink>
            </>
          )}
        </Section>

        {r.glossary.length > 0 && (
          <Section n="08 // Words to know" title="Glossary">
            <dl className="grid gap-4 sm:grid-cols-2">
              {r.glossary.map((g) => <div key={g.term} className="rounded-xl border border-border bg-card p-4"><dt className="font-semibold">{g.term}</dt><dd className="mt-1 text-sm text-fg/80">{g.definition}</dd></div>)}
            </dl>
          </Section>
        )}

        <Section n="09 // Check yourself" title="Quick quiz">
          <Quiz quiz={r.quiz} />
        </Section>

        {tracks.length > 0 && (
          <Section n="10 // Learn first" title="Skuru courses that get you there">
            <ul className="grid gap-3 sm:grid-cols-2">
              {tracks.map((t) => (
                <li key={t.id}><Link to={`/learn/${t.id}`} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 font-semibold hover:border-gold">{t.title} <ArrowRight /></Link></li>
              ))}
            </ul>
          </Section>
        )}

        {r.caveats.length > 0 && (
          <Section n="11 // Read with care" title="Caveats">
            <ul className="list-disc space-y-2 pl-5 text-fg/85">{r.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
          </Section>
        )}

        <Section n="12 // Source" title="The original paper">
          <details className="rounded-xl border border-border bg-card p-4">
            <summary className="cursor-pointer font-semibold">Abstract (from arXiv)</summary>
            <p className="mt-3 text-[15px] leading-relaxed text-fg/80">{p.abstract}</p>
          </details>
          <p className="mt-4 text-sm text-muted-fg">
            {authorLine(p.authors)}. <a className="text-teal-600 underline" href={absUrl(p.id)} target="_blank" rel="noopener noreferrer">arXiv:{p.id}</a>
            {p.categories.length > 0 && <> · {p.categories.join(', ')}</>}. Published {prettyDay(p.publishedAt.slice(0, 10))}.
            The breakdown above is Skuru's own explanation, not the authors'.
          </p>
        </Section>
      </div>
    </article>
  );
}
