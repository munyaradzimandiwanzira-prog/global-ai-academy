import { useEffect, useState } from 'react';
import { ArrowRight } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { DecodeText, HudFrame } from '@/features/papers/parts';
import { AiNote, prettyDay, useCourse } from '@/features/secwatch/parts';
import { AUDIENCE_LABEL, AUDIENCES, type Audience, type LessonCard } from '@shared/secwatch';
import { cn } from '@/lib/utils';

/** The foundation: fixed basics everyone should have, before the daily lessons. */
const FOUNDATION: { title: string; steps: string[] }[] = [
  { title: 'Passwords and passkeys', steps: ['Use a password manager and a different password everywhere.', 'Turn on passkeys where a site offers them.', 'Never reuse your email password.'] },
  { title: 'Two-step sign-in', steps: ['Turn it on for email, banking, cloud and code hosting first.', 'Prefer an authenticator app or security key to SMS.', 'Keep your recovery codes offline.'] },
  { title: 'Phishing', steps: ['Check the sender and the real link before you click.', 'Urgency and secrecy are warning signs.', 'Report it; never enter a password from a link in a message.'] },
  { title: 'Updates', steps: ['Turn on automatic updates for your system, browser and apps.', 'Patch "known exploited" issues first.', 'Replace devices that no longer get updates.'] },
  { title: 'Backups', steps: ['Keep three copies, on two kinds of storage, one offline or off-site.', 'Test that you can restore.', 'Backups are your answer to ransomware.'] },
  { title: 'Using AI tools safely', steps: ['Don\'t paste secrets, keys or private data into AI chats.', 'Install agent skills and plugins only from sources you trust, and read them first.', 'Review what an AI agent runs before it runs it.'] },
];

function Quiz({ quiz }: { quiz: LessonCard['quiz'] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  return (
    <div className="mt-5 space-y-4">
      {quiz.map((q, i) => (
        <fieldset key={i} className="rounded-2xl border border-border p-4">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="font-semibold">{i + 1}. {q.q}</p>
          <div className="mt-2 grid gap-2">
            {q.options.map((o, k) => {
              const show = picked[i] !== undefined;
              return (
                <button key={k} type="button" disabled={show} onClick={() => setPicked((p) => ({ ...p, [i]: k }))}
                  className={cn('rounded-xl border px-4 py-2 text-left text-[15px]', !show && 'border-border hover:border-teal-600',
                    show && k === q.answer && 'border-teal-600 bg-teal-100 text-night dark:bg-teal-500/20 dark:text-sand',
                    show && picked[i] === k && k !== q.answer && 'border-red-500 bg-red-50 text-night dark:bg-red-500/15 dark:text-sand',
                    show && picked[i] !== k && k !== q.answer && 'opacity-60')}>{o}</button>
              );
            })}
          </div>
          {picked[i] !== undefined && <p className="mt-2 text-sm" role="status"><strong>{picked[i] === q.answer ? 'Right.' : 'Not quite.'}</strong> {q.why}</p>}
        </fieldset>
      ))}
    </div>
  );
}

function Checklist({ id, items }: { id: string; items: string[] }) {
  const key = `secwatch.check.${id}`;
  const [done, setDone] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; } });
  const toggle = (x: string) => setDone((d) => { const n = d.includes(x) ? d.filter((y) => y !== x) : [...d, x]; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* ignore */ } return n; });
  return (
    <ul className="mt-4 space-y-2">
      {items.map((x) => (
        <li key={x}><label className="flex cursor-pointer items-start gap-3 text-[15px]"><input type="checkbox" checked={done.includes(x)} onChange={() => toggle(x)} className="mt-1 h-4 w-4 accent-teal-600" /><span className={cn(done.includes(x) && 'text-muted-fg line-through')}>{x}</span></label></li>
      ))}
    </ul>
  );
}

export default function SecurityCourse() {
  const { data, isLoading } = useCourse();
  const [who, setWho] = useState<Audience>('developer');
  useEffect(() => { document.title = 'Security Watch course | Skuru Learning'; return () => { document.title = 'Global AI Academy'; }; }, []);
  const lessons = (data?.lessons ?? []).filter((l) => l.audience === who);

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#07090D] py-14 text-[#F5F0E6] md:py-20">
        <HudFrame />
        <div className="container">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">Security Watch // the course that updates every day</p>
          <DecodeText as="h1" text="LEARN TODAY'S DEFENCES." className="mt-5 block font-display text-4xl font-extrabold leading-none tracking-tight md:text-6xl" />
          <p className="mt-6 max-w-2xl text-lg text-white/80">Start with the foundation, then take the latest lessons for your role. A new lesson arrives each morning from the day's security news.</p>
        </div>
      </section>

      <div className="container max-w-5xl py-10">
        <section aria-labelledby="foundation">
          <h2 id="foundation" className="font-display text-2xl font-bold">Foundation: for everyone</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FOUNDATION.map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-card p-5">
                <h3 className="font-semibold">{f.title}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fg/85">{f.steps.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="daily">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="daily" className="font-display text-2xl font-bold">The latest lessons</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Lessons for">
              {AUDIENCES.map((a) => (
                <button key={a} type="button" onClick={() => setWho(a)} aria-pressed={who === a}
                  className={cn('rounded-full border px-4 py-1.5 text-sm font-semibold', who === a ? 'border-ink bg-ink text-white dark:border-gold dark:bg-gold dark:text-night' : 'border-border hover:bg-muted')}>{AUDIENCE_LABEL[a]}</button>
              ))}
            </div>
          </div>
          {isLoading && <p className="mt-6 text-muted-fg">Loading lessons…</p>}
          {data && !lessons.length && <p className="mt-6 text-muted-fg">No {AUDIENCE_LABEL[who].toLowerCase()} lessons yet. New ones arrive with each morning's briefing.</p>}
          <ol className="mt-6 space-y-8">
            {lessons.map((l) => (
              <li key={l.id} className="rounded-3xl border border-border bg-card p-6 md:p-8">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400">{prettyDay(l.day)} · {AUDIENCE_LABEL[l.audience]}</p>
                <h3 className="mt-2 font-display text-2xl font-bold">{l.title}</h3>
                <Markdown className="prose mt-4 max-w-none dark:prose-invert prose-h2:mt-6 prose-h2:text-xl prose-h3:text-lg">{l.body}</Markdown>
                {l.checklist.length > 0 && <><h4 className="mt-6 font-semibold">Your checklist</h4><Checklist id={l.slug} items={l.checklist} /></>}
                {l.quiz.length > 0 && <><h4 className="mt-6 font-semibold">Check yourself</h4><Quiz quiz={l.quiz} /></>}
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 rounded-3xl bg-[#142B52] p-8 text-white md:p-10">
          <h2 className="font-display text-3xl font-bold">Go deeper and get certified</h2>
          <p className="mt-3 max-w-2xl text-white/80">Security engineering is one of the most needed skills. Train on the defending side in full courses with hands-on labs and verifiable certificates.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/learn/security" color="accent" size="lg" endIcon={<ArrowRight />}>Cybersecurity Essentials</ButtonLink>
            <ButtonLink to="/learn/agentic-security" variant="outlined" color="light" size="lg">Agentic AI Security</ButtonLink>
            <ButtonLink to="/learn/networking" variant="outlined" color="light" size="lg">Networking</ButtonLink>
          </div>
        </section>
        <AiNote className="mt-10" />
      </div>
    </div>
  );
}
