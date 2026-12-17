import { Link } from 'react-router-dom';
import { TrackMark, markColors } from '@/components/ui';
import { Clock, Tag } from '@/components/icons';
import { FORMATS, LEVELS, type Course } from '@/lib/courses';
import { cn } from '@/lib/utils';

const formatLabel = Object.fromEntries(FORMATS.map((f) => [f.id, f.label]));
const levelLabel = Object.fromEntries(LEVELS.map((l) => [l.id, l.label]));

/**
 * One course, the same everywhere: a coloured band with the course mark, the subject and format,
 * the title and one line on what it is, then price and length (what people compare first).
 */
export function CourseCard({ course: c, className, headingLevel = 3 }: { course: Course; className?: string; headingLevel?: 2 | 3 | 4 }) {
  const H = (`h${headingLevel}` as 'h2' | 'h3' | 'h4');
  const { background } = markColors(c.color);
  return (
    <Link
      to={c.href}
      className={cn('group card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] hover:border-teal/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-teal-600', className)}
    >
      <div className="relative flex h-24 items-end px-5 pb-3" style={{ background: `linear-gradient(135deg, ${background}26, ${background}0d)` }} aria-hidden>
        <span className="absolute inset-x-0 top-0 h-1" style={{ background }} />
        <TrackMark short={c.short} color={c.color} size={48} />
        {c.added && isNew(c.added) && <span className="absolute right-4 top-4 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">New</span>}
      </div>
      <div className="flex flex-1 flex-col p-5 pt-4">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-fg">
          {c.subjectLabel}<span aria-hidden> · </span><span className="sr-only">, </span>{formatLabel[c.format]}
        </p>
        <H className="mt-1.5 font-display text-lg font-bold leading-snug group-hover:text-teal-600">{c.title}</H>
        <div className="mt-2 flex-1"><p className="line-clamp-2 text-[15px] text-muted-fg">{c.summary}</p></div>
        <dl className="mt-4 space-y-1.5 border-t border-border pt-3 text-[13px]">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Price</dt>
            <Tag className="h-4 w-4 shrink-0 text-teal-600" />
            <dd className={cn('font-semibold', c.price === 'free' ? 'text-teal-700 dark:text-teal-300' : 'text-fg')}>{c.priceText}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted-fg">
            <dt className="sr-only">Length and level</dt>
            <Clock className="h-4 w-4 shrink-0" />
            <dd>{c.lengthText} · {levelLabel[c.level]}</dd>
          </div>
        </dl>
      </div>
    </Link>
  );
}

/** Added in the last 60 days. */
function isNew(added: string) {
  return Date.now() - Date.parse(added) < 60 * 86_400_000;
}
