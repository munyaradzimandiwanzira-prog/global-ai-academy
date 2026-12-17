import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CourseCard } from '@/components/CourseCard';
import { ChevronDown, Search, X } from '@/components/icons';
import {
  COURSES, FORMATS, LENGTHS, LEVELS, PRICES, SUBJECTS, filterCourses,
  type CourseFilters, type CourseSort,
} from '@/lib/courses';
import { cn } from '@/lib/utils';

type Group = Exclude<keyof CourseFilters, 'q'>;
const GROUPS: { key: Group; title: string; options: { id: string; label: string }[] }[] = [
  { key: 'price', title: 'Price', options: PRICES },
  { key: 'subject', title: 'Subject', options: SUBJECTS },
  { key: 'format', title: 'Format', options: FORMATS },
  { key: 'length', title: 'Length', options: LENGTHS },
  { key: 'level', title: 'Level', options: LEVELS },
];
const SORTS: { id: CourseSort; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'newest', label: 'Newest' },
  { id: 'shortest', label: 'Shortest first' },
  { id: 'az', label: 'A to Z' },
];
const valid: Record<Group, Set<string>> = Object.fromEntries(GROUPS.map((g) => [g.key, new Set(g.options.map((o) => o.id))])) as Record<Group, Set<string>>;
const labelOf = Object.fromEntries(GROUPS.flatMap((g) => g.options.map((o) => [`${g.key}:${o.id}`, o.label])));

/** Filters live in the address (?price=free&subject=ai,agentic), so a filtered list can be shared. */
function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo<CourseFilters>(() => {
    const list = (k: Group) => (params.get(k)?.split(',') ?? []).filter((v) => valid[k].has(v));
    return { q: params.get('q') ?? '', subject: list('subject'), format: list('format'), price: list('price'), length: list('length'), level: list('level') } as CourseFilters;
  }, [params]);
  const sort = (SORTS.find((s) => s.id === params.get('sort'))?.id ?? 'recommended') as CourseSort;
  const update = (patch: Partial<CourseFilters> & { sort?: CourseSort }) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      const value = Array.isArray(v) ? v.join(',') : v;
      if (!value || value === 'recommended') next.delete(k); else next.set(k, String(value));
    }
    setParams(next, { replace: true });
  };
  return { filters, sort, update };
}

/**
 * The public course catalogue: every course with filters for price, subject, format, length and
 * level. Open to everyone; opening a course asks signed-out visitors to create a free account.
 */
export default function Courses() {
  const { filters, sort, update } = useFilters();
  const [q, setQ] = useState(filters.q);
  const results = useMemo(() => filterCourses(COURSES, filters, sort), [filters, sort]);
  const active = GROUPS.flatMap((g) => filters[g.key].map((id) => ({ group: g.key, id })));
  const toggle = (group: Group, id: string) => {
    const cur = filters[group] as string[];
    update({ [group]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  };
  const clearAll = () => { setQ(''); update({ q: '', subject: [], format: [], price: [], length: [], level: [] }); };
  // How many courses an option would show, given the other filters: so no option leads to nothing.
  const countFor = (group: Group, id: string) => filterCourses(COURSES, { ...filters, [group]: [id] }).length;

  const filterPanel = (
    <div className="space-y-6">
      {GROUPS.map((g) => (
        <fieldset key={g.key}>
          <legend className="text-sm font-bold">{g.title}</legend>
          <div className="mt-2 space-y-1">
            {g.options.map((o) => {
              const checked = (filters[g.key] as string[]).includes(o.id);
              const n = countFor(g.key, o.id);
              if (!n && !checked) return null;
              return (
                <label key={o.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[15px] hover:bg-muted">
                  <input type="checkbox" className="h-4 w-4 accent-[#23807F]" checked={checked} onChange={() => toggle(g.key, o.id)} />
                  <span className="flex-1">{o.label}</span>
                  <span className="text-xs tabular-nums text-muted-fg">{n}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );

  return (
    <div className="container py-10 md:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow">Course catalogue</p>
        <h1 className="display-lg mt-2">All courses</h1>
        <p className="lede mt-3 text-fg/80">
          {COURSES.length} courses in coding, AI, data, school subjects and games for children. Most are free; the rest start free and continue with Plus.
        </p>
        <form
          role="search"
          className="mt-6 flex max-w-xl items-center gap-2 rounded-full border border-border bg-card px-4 focus-within:ring-2 focus-within:ring-teal-600"
          onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }}
        >
          <Search className="h-5 w-5 shrink-0 text-muted-fg" />
          <label htmlFor="course-q" className="sr-only">Search courses</label>
          <input
            id="course-q" type="search" value={q} placeholder="Search, e.g. Python, agents, English"
            onChange={(e) => { setQ(e.target.value); update({ q: e.target.value.trim() }); }}
            className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-fg"
          />
        </form>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[15rem_1fr]">
        {/* Filters: a sidebar on wide screens, a collapsible panel on phones. */}
        <aside aria-label="Filter courses" className="hidden lg:block">
          <div className="sticky top-[125px] max-h-[calc(100vh-145px)] overflow-y-auto pr-2">{filterPanel}</div>
        </aside>

        <div>
          <details className="group mb-5 rounded-2xl border border-border bg-card lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold">
              Filters{active.length ? ` (${active.length})` : ''}
              <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-border p-4">{filterPanel}</div>
          </details>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-fg" aria-live="polite">
              <b className="text-fg">{results.length}</b> {results.length === 1 ? 'course' : 'courses'}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-fg">Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value as CourseSort })} className="h-10 rounded-lg border border-border bg-card px-2 font-semibold">
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {(active.length > 0 || filters.q) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {filters.q && <Chip onRemove={() => { setQ(''); update({ q: '' }); }}>“{filters.q}”</Chip>}
              {active.map((a) => <Chip key={`${a.group}:${a.id}`} onRemove={() => toggle(a.group, a.id)}>{labelOf[`${a.group}:${a.id}`]}</Chip>)}
              <button type="button" onClick={clearAll} className="text-sm font-semibold text-teal-600 hover:underline">Clear all</button>
            </div>
          )}

          {results.length ? (
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((c) => <li key={c.id}><CourseCard course={c} headingLevel={2} /></li>)}
            </ul>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
              <p className="font-semibold">No courses match those filters.</p>
              <button type="button" onClick={clearAll} className="btn-outline mt-4">Clear filters</button>
            </div>
          )}

          <p className="mt-10 text-sm text-muted-fg">
            Not sure where to begin? <Link to="/start" className="font-semibold text-teal-600 hover:underline">Answer four questions</Link> and we’ll suggest a first course, or follow a <Link to="/careers" className="font-semibold text-teal-600 hover:underline">career path</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}

function Chip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-teal/10 py-1 pl-3 pr-1 text-sm font-medium text-teal-800 dark:text-teal-200">
      {children}
      <button type="button" onClick={onRemove} aria-label={`Remove ${typeof children === 'string' ? children : 'filter'}`} className={cn('flex h-6 w-6 items-center justify-center rounded-full hover:bg-teal/20')}>
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
