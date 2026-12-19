import { useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';
import { catalog, lessonPath } from '@/lib/catalog';
import { cn } from '@/lib/utils';
import { ESL_BANDS } from '@shared/esl-curriculum';
import { buildMenus, menuOfTrack, type Menu, type MenuId } from './learning-menu';

/**
 * The learning menu under the header, on wider screens.
 *
 * A slim navy bar of plain text links. Hovering (or clicking, or Enter) on a topic drops a panel
 * of the same navy straight out of the bar while the page behind dims and blurs: on the left the
 * topic's name and what it covers, on the right short columns of tracks. Moving along the bar swaps
 * the panel at once; leaving the bar and panel closes it after a short grace period, so a diagonal
 * mouse path doesn't snap it shut.
 */

const INTRO: Record<MenuId, { text: string; all: string }> = {
  aiml: { text: 'From the maths underneath every model to agents that plan, call tools and act. Run real code in every lesson.', all: 'All AI/ML courses' },
  cambridge: { text: 'School courses that follow Cambridge stages and levels, with Zuva as a patient tutor and reports for teachers. Our own mapping, not endorsed by Cambridge.', all: 'All Cambridge courses' },
  coding: { text: 'Languages, the web, databases and the tools engineers use every day. Start from zero or sharpen what you know.', all: 'All coding courses' },
  apps: { text: 'Build apps for Android and iPhone, ship and secure software in the cloud, and program real hardware.', all: 'All apps, cloud and hardware courses' },
};

const CAMBRIDGE = [
  { to: '/cambridge/esl', title: 'English as a Second Language', meta: `Ages 2–20 · ${ESL_BANDS.length} levels` },
  { to: '/cambridge/maths', title: 'Primary Maths', meta: 'Stages 1–6 · number, geometry, data' },
  { to: '/kids/curriculum', title: 'Kids Zone by Cambridge stage', meta: 'Coding, science and maths games' },
];

/** At most this many tracks per column; the rest are one "more" link into the catalogue. */
const PER_SECTION = 4;
const OPEN_DELAY = 70;
const CLOSE_DELAY = 160;

const subjectsOf = (tracks: { category: string }[]) => [...new Set(tracks.map((t) => t.category))].join(',');

export function CategoryBar() {
  const menus = useMemo(() => buildMenus(catalog), []);
  const [open, setOpen] = useState<MenuId | null>(null);
  const [backdropTop, setBackdropTop] = useState(0);
  const location = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const triggers = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});
  const panelId = useId();
  const path = location.pathname;

  const current: MenuId | 'kids' | 'start' | undefined =
    path.startsWith('/cambridge') ? 'cambridge'
      : path.startsWith('/kids') ? 'kids'
        : path === '/start' || path.startsWith('/learn/start-here') ? 'start'
          : path.startsWith('/learn/') ? menuOfTrack(menus, path.split('/')[2] ?? '')
            : undefined;

  const later = useCallback((fn: () => void, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(fn, ms); }, []);
  const close = useCallback((focusTrigger = false) => {
    window.clearTimeout(timer.current);
    setOpen((was) => { if (focusTrigger && was) triggers.current[was]?.focus(); return null; });
  }, []);

  useEffect(() => close(), [path, close]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    // The dimmed backdrop starts where the bar ends, so the header itself stays sharp.
    setBackdropTop(root.current?.getBoundingClientRect().bottom ?? 0);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(true);
    const onDown = (e: MouseEvent) => root.current && !root.current.contains(e.target as Node) && close();
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open, close]);

  // Hover opens only for a real mouse; touch and pen use tap (click), keyboards use Enter/Space.
  const hoverOpen = (id: MenuId | null) => (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (id === null) return later(() => setOpen(null), OPEN_DELAY);
    later(() => setOpen(id), open ? 0 : OPEN_DELAY);
  };
  const leaveAll = (e: ReactPointerEvent) => { if (e.pointerType === 'mouse') later(() => setOpen(null), CLOSE_DELAY); };
  const stay = (e: ReactPointerEvent) => { if (e.pointerType === 'mouse') window.clearTimeout(timer.current); };

  const link = (on: boolean) => cn(
    'relative flex h-11 items-center whitespace-nowrap px-3 text-[14px] font-medium tracking-[0.01em] transition-colors duration-150',
    'after:absolute after:inset-x-3 after:bottom-2 after:h-[2px] after:origin-left after:scale-x-0 after:rounded-full after:bg-teal-400 after:transition-transform after:duration-200',
    'hover:text-white hover:after:scale-x-100 focus-visible:outline-none focus-visible:after:scale-x-100 focus-visible:text-white',
    'motion-reduce:after:transition-none',
    on ? 'text-white after:scale-x-100' : 'text-white/75',
  );

  const trigger = (m: Pick<Menu, 'id' | 'label'>) => (
    <button
      key={m.id}
      ref={(el) => { triggers.current[m.id] = el; }}
      type="button"
      className={link(open === m.id || (!open && current === m.id))}
      aria-expanded={open === m.id}
      aria-controls={panelId}
      onPointerEnter={hoverOpen(m.id)}
      onClick={() => { window.clearTimeout(timer.current); setOpen(open === m.id ? null : m.id); }}
    >
      {m.label}
    </button>
  );

  const [aiml, ...rest] = menus;
  const active = open ? menus.find((m) => m.id === open) : undefined;
  const intro = open ? INTRO[open] : undefined;
  const allHref = active && open !== 'cambridge' ? `/courses?subject=${subjectsOf(active.sections.flatMap((s) => s.tracks))}` : '/cambridge';

  return (
    <div ref={root} className="relative" onPointerLeave={leaveAll} onPointerEnter={stay}>
      <div className="relative z-10 border-t border-white/[0.06] bg-ink-900 text-white dark:bg-night">
        <nav aria-label="Learning paths" className="container">
          <div className="-mx-3 flex items-center">
            {aiml && trigger(aiml)}
            {trigger({ id: 'cambridge', label: 'Cambridge' })}
            {rest.filter((m) => m.id !== 'cambridge').map(trigger)}
            <Link to="/languages" lang="en" className={link(path.startsWith('/languages'))} aria-current={path.startsWith('/languages') ? 'page' : undefined} onPointerEnter={hoverOpen(null)}>Chinese ⇄ English</Link>
            <Link to="/kids" className={link(current === 'kids')} aria-current={current === 'kids' ? 'page' : undefined} onPointerEnter={hoverOpen(null)}>Kids Zone</Link>
            <Link to="/start" className={link(current === 'start')} aria-current={current === 'start' ? 'page' : undefined} onPointerEnter={hoverOpen(null)}>Start here</Link>
            <Link to="/courses" className={cn(link(path === '/courses'), 'ml-auto gap-1.5')} onPointerEnter={hoverOpen(null)}>
              All courses <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </div>

      {/* The page behind dims and blurs while a panel is open; clicking it closes the panel. */}
      <div
        aria-hidden="true"
        onClick={() => close()}
        style={{ top: backdropTop }}
        className={cn(
          'fixed inset-x-0 bottom-0 bg-ink-900/35 backdrop-blur-[6px] transition-opacity duration-200 motion-reduce:transition-none',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <div
        id={panelId}
        role="region"
        aria-label={open === 'cambridge' ? 'Cambridge' : active?.label ?? 'Learning paths'}
        hidden={!open}
        className="absolute inset-x-0 top-full z-10 max-h-[calc(100vh-7rem)] origin-top animate-menu-drop overflow-y-auto overscroll-contain bg-ink-900 text-white shadow-[0_24px_48px_-12px_rgba(6,14,30,.55)] motion-reduce:animate-none dark:bg-night"
      >
        {open && intro && (
          <div className="container grid gap-10 pb-12 pt-9 lg:grid-cols-[minmax(0,18rem)_1fr] xl:gap-16">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/55">{open === 'cambridge' ? 'Cambridge' : active?.label}</p>
              <p className="mt-4 text-[15px] leading-relaxed text-white/85">{intro.text}</p>
              <Link to={allHref} className="group mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-teal-400 hover:text-white">
                {intro.all}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {open === 'cambridge' ? (
              <ul className="grid content-start gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
                {CAMBRIDGE.map((c) => (
                  <li key={c.to}>
                    <Link to={c.to} className="group flex gap-3">
                      <span aria-hidden className="mt-[3px] text-[18px] leading-none text-white/45 transition-colors group-hover:text-teal-400">+</span>
                      <span>
                        <span className="block font-display text-[18px] leading-snug text-white transition-colors group-hover:text-teal-100">{c.title}</span>
                        <span className="mt-1 block text-[13px] text-white/55">{c.meta}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="grid content-start gap-x-10 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
                {active?.sections.map((s) => {
                  const shown = s.tracks.slice(0, PER_SECTION);
                  const more = s.tracks.length - shown.length;
                  return (
                    <section key={s.label} aria-label={s.label}>
                      <h3 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/55">{s.label}</h3>
                      <ul className="mt-3.5 space-y-2.5">
                        {shown.map((t) => (
                          <li key={t.id}>
                            <Link to={lessonPath(t.id)} className="group flex items-baseline gap-3">
                              <span aria-hidden className="text-[17px] leading-none text-white/45 transition-colors group-hover:text-teal-400">+</span>
                              <span className="font-display text-[17px] leading-snug text-white transition-colors group-hover:text-teal-100">{t.title}</span>
                              {t.premium && <span className="ml-auto shrink-0 rounded-full border border-white/20 px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wider text-white/60" title="Free preview, then Plus">Plus</span>}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      {more > 0 && (
                        <Link to={`/courses?subject=${subjectsOf(s.tracks)}`} className="mt-3 inline-block text-[13px] font-semibold text-white/60 hover:text-teal-400">
                          + {more} more
                        </Link>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
