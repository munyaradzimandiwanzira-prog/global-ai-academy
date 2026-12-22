import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from '@/components/icons';
import { cn } from '@/lib/utils';

export interface ShowcaseSlide { id: string; label: string; node: ReactNode }

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Elements a swipe must never hijack: the code editor, form fields and rows that scroll sideways. */
const NO_SWIPE = '.cm-editor, input, textarea, select, [data-no-swipe], [role="slider"]';

/**
 * The home page showcase: the page's sections as slides that slide left in rotation, with a
 * numbered tab rail (the active tab fills as its time runs out, Anduril-style).
 *
 * Accessibility (WAI-ARIA tabbed carousel): a pause/play button; rotation also stops while the
 * pointer is over it, while anything inside has focus, while it is off screen or the tab is
 * hidden, and never starts for people who ask for reduced motion. Arrow keys move between tabs,
 * hidden slides are inert, and every slide stays in the page for search engines.
 */
export function Showcase({ slides, interval = 9000, label = 'Explore Skuru Learning' }: { slides: ShowcaseSlide[]; interval?: number; label?: string }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [height, setHeight] = useState<number | undefined>();
  const root = useRef<HTMLElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const running = playing && !hovered && !focused && visible;

  const go = useCallback((i: number, focusTab = false) => {
    const next = (i + n) % n;
    setActive(next);
    if (focusTab) tabRefs.current[next]?.focus();
  }, [n]);

  // Only rotate while on screen and while the browser tab is visible.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // "On screen" means at least 120px of it shows: the showcase is taller than most screens, so a
    // share of its height would keep it paused while people are looking at it.
    const io = new IntersectionObserver(
      ([e]) => setVisible(!!e && e.intersectionRect.height >= Math.min(120, window.innerHeight / 4) && document.visibilityState === 'visible'),
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === 'visible' && el.getBoundingClientRect().bottom > 0);
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  // The frame takes the height of the slide on show, and follows it if that slide grows.
  useLayoutEffect(() => {
    const el = slideRefs.current[active];
    if (!el) return;
    setHeight(el.offsetHeight);
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  // Keep the active tab in view in the rail (phones scroll the rail sideways).
  useEffect(() => {
    const tab = tabRefs.current[active];
    const rail = tab?.parentElement;
    if (tab && rail) rail.scrollTo({ left: tab.offsetLeft - rail.clientWidth / 2 + tab.clientWidth / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [active]);

  const onKeyTabs = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: n - 1 };
    if (e.key in keys) { e.preventDefault(); go(keys[e.key]!, true); }
  };

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      data-state={running ? 'running' : 'paused'}
      className="relative bg-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}
    >
      {/* Rail: numbered tabs with a filling bar, plus pause and arrows. */}
      <div className="sticky top-16 z-30 border-b border-border bg-[#07090D]/95 text-white backdrop-blur md:top-[110px]">
        <div className="container flex items-center gap-2 py-2">
          <p className="hidden shrink-0 pr-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/45 xl:block" aria-hidden="true">
            Explore <span className="text-[#D4A64A]">{String(active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
          </p>
          <div role="tablist" aria-label="Choose a section" onKeyDown={onKeyTabs}
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-no-swipe>
            {slides.map((s, i) => {
              const on = i === active;
              return (
                <button key={s.id} ref={(el) => { tabRefs.current[i] = el; }} role="tab" id={`showcase-tab-${s.id}`} aria-selected={on} aria-controls={`showcase-slide-${s.id}`}
                  tabIndex={on ? 0 : -1} onClick={() => go(i)}
                  className={cn('group relative shrink-0 overflow-hidden rounded-md px-3 pb-2.5 pt-2 text-left transition-colors', on ? 'bg-white/10 text-white' : 'text-white/55 hover:bg-white/5 hover:text-white')}>
                  <span className="block font-mono text-[10px] tracking-[0.18em] text-[#D4A64A]/80">{String(i + 1).padStart(2, '0')}</span>
                  <span className="block whitespace-nowrap text-[13px] font-semibold">{s.label}</span>
                  <span aria-hidden="true" className="absolute inset-x-2 bottom-1 h-[2px] rounded bg-white/10">
                    {on && (
                      <span key={`${active}`} className="block h-full origin-left rounded bg-[#D4A64A] motion-reduce:hidden"
                        style={{ animation: `showcase-fill ${interval}ms linear forwards`, animationPlayState: running ? 'running' : 'paused' }}
                        onAnimationEnd={() => go(active + 1)} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause the slides' : 'Play the slides'}
              className="grid h-10 w-10 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white">
              {playing ? <Pause className="text-[22px]" /> : <Play className="text-[22px]" />}
            </button>
            <button type="button" onClick={() => go(active - 1)} aria-label="Previous section" className="grid h-10 w-10 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"><ChevronLeft className="text-[22px]" /></button>
            <button type="button" onClick={() => go(active + 1)} aria-label="Next section" className="grid h-10 w-10 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"><ChevronRight className="text-[22px]" /></button>
          </div>
        </div>
      </div>

      <div
        className="overflow-hidden transition-[height] duration-500 ease-out motion-reduce:transition-none"
        style={{ height }}
        onPointerDown={(e) => { if (!(e.target as Element).closest(NO_SWIPE)) touch.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => {
          const t = touch.current; touch.current = null;
          if (!t) return;
          const dx = e.clientX - t.x, dy = e.clientY - t.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(active + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="flex items-start transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none" style={{ transform: `translateX(-${active * 100}%)` }}>
          {slides.map((s, i) => (
            <div
              key={s.id}
              ref={(el) => { slideRefs.current[i] = el; }}
              id={`showcase-slide-${s.id}`}
              role="tabpanel"
              aria-roledescription="slide"
              aria-labelledby={`showcase-tab-${s.id}`}
              aria-hidden={i !== active}
              {...(i !== active ? { inert: '' } : {})}
              className="w-full shrink-0"
            >
              {s.node}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
