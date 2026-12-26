import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { DecodeText, HudFrame } from '@/features/papers/parts';
import { AiNote, prettyDay, Severity, useBriefs } from '@/features/secwatch/parts';

export default function SecurityHub() {
  const { data, isLoading } = useBriefs();
  const [latest, ...rest] = data?.items ?? [];
  useEffect(() => { document.title = 'Security Watch: daily cybersecurity briefing | Skuru Learning'; return () => { document.title = 'Global AI Academy'; }; }, []);

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#07090D] py-16 text-[#F5F0E6] md:py-24">
        <pre aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden whitespace-pre p-10 font-mono text-[12px] leading-6 text-[#3FA3A1]/[0.08] [mask-image:linear-gradient(90deg,#000,transparent_75%)]">
          {Array.from({ length: 40 }, (_, i) => `DENY tcp 203.0.113.${(i * 37) % 250}:443  rule=${['sqli', 'rate', 'bot', 'kev'][i % 4]}   ALLOW 198.51.100.${(i * 11) % 250}  mfa=ok`).join('\n')}
        </pre>
        <HudFrame />
        <div className="container">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">Security Watch // daily briefing // reviewed by Zuva</p>
          <DecodeText as="h1" text="STAY AHEAD OF THE ATTACKERS." className="mt-5 block max-w-4xl font-display text-4xl font-extrabold leading-[1.02] tracking-tight md:text-7xl" />
          <p className="mt-6 max-w-2xl text-lg text-white/80">
            Every morning: the security news that matters, what it means, and exactly what developers, executives and IT teams should do about it.
            Then learn the skills properly in Skuru's security courses.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/security/course" color="accent" size="lg" endIcon={<ArrowRight />}>Today's lessons</ButtonLink>
            <ButtonLink to="/learn/security" variant="outlined" color="light" size="lg">Cybersecurity Essentials</ButtonLink>
            <ButtonLink to="/learn/agentic-security" variant="outlined" color="light" size="lg">Agentic AI Security</ButtonLink>
          </div>
        </div>
      </section>

      <div className="container py-12">
        {isLoading && <p className="text-muted-fg">Loading the briefings…</p>}
        {data && !latest && <p className="max-w-xl text-muted-fg">The first Security Watch briefing arrives with the next morning run. Check back tomorrow.</p>}
        {latest && (
          <Link to={`/security/${latest.day}`} className="group block rounded-3xl border border-border bg-card p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg md:p-10">
            <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-teal-700 dark:text-teal-400">Latest · {prettyDay(latest.day)} <Severity level={latest.severity} /></p>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight group-hover:underline md:text-4xl">{latest.headline}</h2>
            <p className="mt-4 max-w-3xl text-lg text-fg/80">{latest.summary}</p>
            <p className="mt-6 inline-flex items-center gap-2 font-semibold text-teal-700 dark:text-teal-400">Read the briefing ({latest.stories} stories) <ArrowRight /></p>
          </Link>
        )}
        {rest.length > 0 && (
          <section className="mt-12" aria-labelledby="past">
            <h2 id="past" className="font-display text-2xl font-bold">Earlier briefings</h2>
            <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
              {rest.map((b) => (
                <li key={b.day}>
                  <Link to={`/security/${b.day}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-muted">
                    <span className="w-28 shrink-0 font-mono text-xs text-muted-fg">{prettyDay(b.day)}</span>
                    <Severity level={b.severity} />
                    <span className="min-w-0 flex-1 font-semibold">{b.headline}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <AiNote className="mt-10 max-w-3xl" />
      </div>
    </div>
  );
}
