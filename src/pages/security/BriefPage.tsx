import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ExternalLink } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { DecodeText, HudFrame } from '@/features/papers/parts';
import { AiNote, prettyDay, Severity, useBrief } from '@/features/secwatch/parts';
import { AUDIENCE_LABEL, AUDIENCES, type Audience } from '@shared/secwatch';
import { cn } from '@/lib/utils';
import NotFound from '../NotFound';

const STEP_KEY: Record<Audience, 'developerSteps' | 'executiveSteps' | 'platformSteps'> = { developer: 'developerSteps', executive: 'executiveSteps', platform: 'platformSteps' };

export default function BriefPage() {
  const { day = '' } = useParams();
  const { data, isLoading, isError } = useBrief(day);
  const [who, setWho] = useState<Audience>('developer');
  const b = data?.brief;
  useEffect(() => { if (b) document.title = `${b.brief.headline} | Security Watch | Skuru Learning`; return () => { document.title = 'Global AI Academy'; }; }, [b]);
  if (isLoading) return <div className="container py-24 text-muted-fg">Loading the briefing…</div>;
  if (isError || !b) return <NotFound />;
  const r = b.brief;
  const src = new Map(b.sources.map((s) => [s.id, s]));

  return (
    <article>
      <header className="relative isolate overflow-hidden bg-[#07090D] py-14 text-[#F5F0E6] md:py-20">
        <HudFrame />
        <div className="container max-w-5xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]"><Link to="/security" className="hover:underline">Security Watch</Link> // {prettyDay(b.day)}</p>
          <DecodeText as="h1" text={r.headline} className="mt-5 block font-display text-3xl font-extrabold leading-[1.05] tracking-tight md:text-5xl" />
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/85">{r.summary}</p>
          <p className="mt-6 max-w-3xl border-l-2 border-[#3FA3A1] pl-4 text-white/75"><span className="font-mono text-xs uppercase tracking-[0.18em] text-[#3FA3A1]">The trend</span><br />{r.trend}</p>
        </div>
      </header>

      <div className="container max-w-5xl py-10">
        <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b border-border bg-bg/95 px-4 py-3 backdrop-blur md:top-[110px]" role="group" aria-label="Show steps for">
          <span className="mr-1 text-sm text-muted-fg">Steps for</span>
          {AUDIENCES.map((a) => (
            <button key={a} type="button" onClick={() => setWho(a)} aria-pressed={who === a}
              className={cn('rounded-full border px-4 py-1.5 text-sm font-semibold', who === a ? 'border-ink bg-ink text-white dark:border-gold dark:bg-gold dark:text-night' : 'border-border hover:bg-muted')}>
              {AUDIENCE_LABEL[a]}
            </button>
          ))}
        </div>

        <ol className="space-y-8">
          {r.stories.map((s, i) => {
            const source = src.get(s.itemId);
            return (
              <li key={i} className="rounded-3xl border border-border bg-card p-6 md:p-8">
                <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-muted-fg">{String(i + 1).padStart(2, '0')} <Severity level={s.severity} /></p>
                <h2 className="mt-3 font-display text-2xl font-bold">{s.title}</h2>
                <p className="mt-3 text-[17px] leading-relaxed">{s.what}</p>
                <p className="mt-2 text-fg/75"><strong>Who is affected:</strong> {s.whoIsAffected}</p>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl bg-muted/60 p-4">
                    <h3 className="font-semibold">What {AUDIENCE_LABEL[who].toLowerCase()} should do</h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px]">{s[STEP_KEY[who]].map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                  {s.checkYourself.length > 0 && (
                    <div className="rounded-2xl bg-teal-50 p-4 dark:bg-teal-500/10">
                      <h3 className="font-semibold">Check yourself</h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px]">{s.checkYourself.map((x) => <li key={x}>{x}</li>)}</ul>
                    </div>
                  )}
                </div>
                {source && (
                  <p className="mt-5 text-sm text-muted-fg">
                    Source: <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-teal-700 underline dark:text-teal-400">{source.sourceName}: {source.title} <ExternalLink className="text-[14px]" /></a>
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <section className="mt-12 rounded-3xl bg-[#142B52] p-8 text-white md:p-10" aria-labelledby="learn">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">Today's lesson · {AUDIENCE_LABEL[r.lesson.audience]}</p>
          <h2 id="learn" className="mt-3 font-display text-3xl font-bold">{r.lesson.title}</h2>
          <p className="mt-3 max-w-2xl text-white/80">A short lesson with a checklist and a quick quiz, built from today's news. It joins the Security Watch course.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/security/course" color="accent" size="lg" endIcon={<ArrowRight />}>Take today's lesson</ButtonLink>
            <ButtonLink to="/learn/security" variant="outlined" color="light" size="lg">Cybersecurity Essentials</ButtonLink>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="sources">
          <h2 id="sources" className="font-display text-xl font-bold">All sources</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {b.sources.map((s) => (
              <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline dark:text-teal-400">{s.title}</a> <span className="text-muted-fg">· {s.sourceName} · {s.publishedAt.slice(0, 10)}</span></li>
            ))}
          </ul>
        </section>
        <AiNote className="mt-10" />
      </div>
    </article>
  );
}
