import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Download, Search } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { DecodeText, HudFrame } from '@/features/papers/parts';
import { CHECKS, useSkills, VerifiedBadge } from '@/features/skills/parts';
import { CATEGORY_LABEL, SKILL_CATEGORIES, type SkillCard } from '@shared/skills';
import { cn, timeAgo } from '@/lib/utils';

function Card({ s }: { s: SkillCard }) {
  return (
    <Link to={`/skills/${s.slug}`} className="group flex flex-col rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-fg">{CATEGORY_LABEL[s.category]}</span>
        <VerifiedBadge small />
      </div>
      <h3 className="mt-3 font-mono text-lg font-semibold text-fg group-hover:text-teal-700 dark:group-hover:text-teal-400">{s.name}</h3>
      <p className="mt-2 line-clamp-3 flex-1 text-[15px] text-fg/80">{s.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-fg">
        <span>by {s.author}</span>
        <span>v{s.version}</span>
        <span className="inline-flex items-center gap-1"><Download className="text-[14px]" /> {s.downloads}</span>
        {s.hasScripts && <span className="inline-flex items-center gap-1"><Code2 className="text-[14px]" /> scripts</span>}
        <span>checked {timeAgo(s.verifiedAt)}</span>
      </div>
    </Link>
  );
}

export default function SkillsHub() {
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'popular' | 'new'>('popular');
  useEffect(() => { const t = setTimeout(() => setQ(search.trim()), 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { document.title = 'Skills Exchange | Skuru Learning'; return () => { document.title = 'Global AI Academy'; }; }, []);
  const { data, isLoading } = useSkills({ category, search: q, sort });

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#07090D] py-14 text-[#F5F0E6] md:py-20">
        <HudFrame />
        <div className="container">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]">Skills Exchange // every skill checked three times</p>
          <DecodeText as="h1" text="AI SKILLS YOU CAN TRUST." className="mt-5 block font-display text-4xl font-extrabold leading-none tracking-tight md:text-6xl" />
          <p className="mt-6 max-w-2xl text-lg text-white/80">
            Skills teach AI agents like Claude new jobs, and they run with your permissions. Thousands of fake ones have been used to steal passwords. Every skill here passed fixed safety rules, a full read by Zuva, and a person's approval.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/skills/submit" color="accent" size="lg" endIcon={<ArrowRight />}>Share a skill</ButtonLink>
            <ButtonLink to="/security" variant="outlined" color="light" size="lg">Why skills are a target</ButtonLink>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <div className="container grid gap-6 py-8 md:grid-cols-3">
          {CHECKS.map((c) => (
            <div key={c.n}>
              <p className="font-mono text-xs text-teal-700 dark:text-teal-400">{c.n}</p>
              <h2 className="mt-1 font-display text-lg font-bold">{c.title}</h2>
              <p className="mt-1 text-sm text-fg/75">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="container py-10">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[240px] flex-1">
            <span className="sr-only">Search skills</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-muted-fg" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skills" maxLength={60}
              className="h-11 w-full rounded-full border border-border bg-card pl-10 pr-4 text-[15px] outline-none focus:border-teal-600" />
          </label>
          <div className="flex rounded-full border border-border p-1" role="group" aria-label="Sort">
            {(['popular', 'new'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}
                className={cn('rounded-full px-4 py-1.5 text-sm font-semibold', sort === s && 'bg-ink text-white dark:bg-gold dark:text-night')}>{s === 'popular' ? 'Most used' : 'Newest'}</button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
          {['', ...SKILL_CATEGORIES].map((c) => (
            <button key={c || 'all'} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
              className={cn('rounded-full border px-3.5 py-1 text-sm font-medium', category === c ? 'border-teal-600 bg-teal-600 text-white' : 'border-border hover:bg-muted')}>
              {c ? CATEGORY_LABEL[c as keyof typeof CATEGORY_LABEL] : 'All'}
            </button>
          ))}
        </div>

        {isLoading && <p className="mt-8 text-muted-fg">Loading skills…</p>}
        {data && !data.items.length && (
          <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="font-display text-xl font-bold">{q || category ? 'No skills match that yet.' : 'The first verified skills are on their way.'}</p>
            <p className="mt-2 text-muted-fg">Built a skill that helps you work? Share it and it will be checked for everyone.</p>
            <ButtonLink to="/skills/submit" className="mt-5" endIcon={<ArrowRight />}>Share a skill</ButtonLink>
          </div>
        )}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data?.items.map((s) => <Card key={s.slug} s={s} />)}</div>

        <p className="mt-12 max-w-3xl text-sm text-muted-fg">
          Checks lower the risk but can't remove it. Read a skill's files before you install it, keep your AI tool's permission prompts on, and report anything that looks wrong. <Link to="/skills/mine" className="text-teal-700 underline dark:text-teal-400">Your uploads</Link>
        </p>
      </div>
    </div>
  );
}
