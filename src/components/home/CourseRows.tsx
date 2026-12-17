import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CourseCard } from '@/components/CourseCard';
import { ArrowRight } from '@/components/icons';
import { api } from '@/lib/api';
import { catalog } from '@/lib/catalog';
import { COURSES, courseById, featuredCourses, quickStarts, recentCourses, type Course } from '@/lib/courses';

export interface Highlights {
  trending: { id: string; learners: number }[];
  stats: { learners: number; countries: number };
}

export const useHighlights = () =>
  useQuery({ queryKey: ['highlights'], queryFn: () => api.get<Highlights>('/api/highlights'), staleTime: 10 * 60_000, retry: false });

/**
 * Course rows under the hero, like a university course site: featured, trending (real use in the
 * last two weeks, hidden until enough people use the site), recently added and quick starts.
 * Each row scrolls sideways on a phone and links to the matching catalogue view.
 */
export function CourseRows() {
  const { data } = useHighlights();
  const trending = (data?.trending ?? []).map((t) => courseById(t.id)).filter((c): c is Course => !!c);
  const rows: { id: string; title: string; text: string; courses: Course[]; more: string }[] = [
    { id: 'featured', title: 'Featured', text: 'Where most learners start.', courses: featuredCourses(), more: '/courses' },
    ...(trending.length >= 4 ? [{ id: 'trending', title: 'Trending', text: 'What learners used most in the last two weeks.', courses: trending, more: '/courses' }] : []),
    { id: 'new', title: 'Recently added', text: 'New courses on the site.', courses: recentCourses(), more: '/courses?sort=newest' },
    { id: 'quick', title: 'Quick starts', text: 'Short tracks you can finish in an afternoon.', courses: quickStarts(), more: '/courses?length=short&sort=shortest' },
  ];

  return (
    <section aria-labelledby="courses-heading" className="py-14 md:py-20">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="courses-heading" className="display-lg">Find a course</h2>
            <p className="lede mt-3 max-w-xl text-fg/80">{COURSES.length} courses. Most are free, and the rest start free.</p>
          </div>
          <Link to="/courses" className="btn-primary btn-lg">Browse all courses <ArrowRight /></Link>
        </div>

        <div className="mt-10 space-y-12">
          {rows.filter((r) => r.courses.length).map((r) => (
            <div key={r.id} role="region" aria-labelledby={`row-${r.id}`}>
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h3 id={`row-${r.id}`} className="font-display text-2xl font-bold">{r.title}</h3>
                  <p className="mt-0.5 text-[15px] text-muted-fg">{r.text}</p>
                </div>
                <Link to={r.more} className="shrink-0 text-sm font-semibold text-teal-600 hover:underline">View all<span className="sr-only"> {r.title.toLowerCase()} courses</span></Link>
              </div>
              <ul className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 pt-1 scrollbar-none">
                {r.courses.map((c) => (
                  <li key={c.id} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-3rem)/4)]">
                    <CourseCard course={c} headingLevel={4} className="[&_h4]:text-base" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Honest numbers: learner and country counts only appear once they are big enough to mean something. */
export function HomeStats() {
  const { data } = useHighlights();
  const lessons = catalog.reduce((n, t) => n + t.lessons.length, 0);
  const items = [
    { value: COURSES.length, label: 'Courses' },
    { value: lessons, label: 'Lessons' },
    ...(data && data.stats.learners >= 100 ? [{ value: data.stats.learners, label: 'Learners' }] : []),
    ...(data && data.stats.countries >= 5 ? [{ value: data.stats.countries, label: 'Countries' }] : []),
  ];
  return (
    <section aria-label="Global AI Academy in numbers" className="border-y border-border bg-granite-100 dark:bg-night-800">
      <dl className="container flex flex-wrap justify-center gap-x-16 gap-y-8 py-12 md:gap-x-28">
        {items.map((s) => (
          <div key={s.label} className="min-w-[7rem] text-center">
            <dt className="text-sm font-semibold uppercase tracking-[0.12em] text-muted-fg">{s.label}</dt>
            <dd className="mt-1 font-display text-4xl font-bold tabular-nums md:text-5xl">{s.value.toLocaleString()}{s.label === 'Learners' ? '+' : ''}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
