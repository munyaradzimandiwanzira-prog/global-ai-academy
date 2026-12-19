import { cn } from '@/lib/utils';
import { markColors } from './TrackMark';
import { thumbFor, type Glyph } from '@/lib/thumbs';

/**
 * A course thumbnail: the course's name in large type on its own colour, with an original line icon
 * for the subject. Names are set as plain text; no third-party logos are drawn or embedded.
 */
export function CourseThumb({ id, title, color, size = 'card', className, children }: {
  id: string; title: string; color: string; size?: 'card' | 'hero'; className?: string; children?: React.ReactNode;
}) {
  const t = thumbFor(id, title);
  const { background, color: fg } = markColors(color);
  const hero = size === 'hero';
  const long = t.label.length > 11;
  return (
    <div
      className={cn('relative isolate flex overflow-hidden', hero ? 'h-40 items-end p-6 sm:h-48' : 'h-32 items-end px-5 pb-4', className)}
      style={{ background, color: fg }}
      aria-hidden
    >
      {/* depth: a soft light from the top left and a dot grid, both in the text colour so they suit light and dark fills */}
      <span className="pointer-events-none absolute inset-0 -z-10" style={{ background: `radial-gradient(120% 90% at 0% 0%, ${fg}26, transparent 60%)` }} />
      <span className="pointer-events-none absolute inset-0 -z-10 opacity-[0.13]" style={{ backgroundImage: `radial-gradient(${fg} 1px, transparent 1.4px)`, backgroundSize: '14px 14px', maskImage: 'linear-gradient(115deg, transparent 35%, #000 85%)', WebkitMaskImage: 'linear-gradient(115deg, transparent 35%, #000 85%)' }} />
      <GlyphIcon glyph={t.glyph} className={cn('absolute opacity-90', hero ? 'right-6 top-6 h-16 w-16 sm:h-20 sm:w-20' : 'right-4 top-4 h-11 w-11')} />
      <span
        className={cn('relative max-w-[78%] font-display font-bold leading-[0.95] tracking-[-0.02em]', hero ? (long ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl') : long ? 'text-[22px]' : 'text-[28px]')}
        style={{ textWrap: 'balance' } as React.CSSProperties}
      >
        {t.label}
      </span>
      {children}
    </div>
  );
}

/** Original 24×24 line icons, one per kind of subject. */
export function GlyphIcon({ glyph, className }: { glyph: Glyph; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {GLYPHS[glyph]}
    </svg>
  );
}

const GLYPHS: Record<Glyph, React.ReactNode> = {
  code: <><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /><path d="m13.5 4-3 16" /></>,
  braces: <><path d="M8 4c-2 0-3 1-3 3v2c0 1.5-1 3-2 3 1 0 2 1.5 2 3v2c0 2 1 3 3 3" /><path d="M16 4c2 0 3 1 3 3v2c0 1.5 1 3 2 3-1 0-2 1.5-2 3v2c0 2-1 3-3 3" /><circle cx="12" cy="12" r="1" /></>,
  terminal: <><rect x="2.5" y="4" width="19" height="16" rx="2.5" /><path d="m6.5 9 3 3-3 3" /><path d="M12 15h5" /></>,
  chip: <><rect x="6" y="6" width="12" height="12" rx="1.5" /><rect x="9" y="9" width="6" height="6" rx=".5" /><path d="M9 2.5V6M12 2.5V6M15 2.5V6M9 18v3.5M12 18v3.5M15 18v3.5M2.5 9H6M2.5 12H6M2.5 15H6M18 9h3.5M18 12h3.5M18 15h3.5" /></>,
  gpu: <><rect x="2.5" y="6" width="19" height="11" rx="1.5" /><circle cx="8" cy="11.5" r="3" /><circle cx="16" cy="11.5" r="3" /><path d="M8 8.5v6M5 11.5h6M16 8.5v6M13 11.5h6" opacity=".55" /><path d="M5 17v2.5M9 17v2.5M13 17v2.5" /></>,
  database: <><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" /><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13" /><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" /></>,
  graph: <><circle cx="5.5" cy="6" r="2.3" /><circle cx="18.5" cy="5" r="2.3" /><circle cx="12" cy="13" r="2.6" /><circle cx="5" cy="19" r="2.1" /><circle cx="19" cy="18.5" r="2.1" /><path d="m7.4 7.5 2.8 3.6M16.7 6.6l-3 4.2M10.1 14.9l-3.5 2.6M14.2 14.6l3.1 2.6M7.8 6l8.4-.8" /></>,
  brain: <><path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 2.5c1.7 0 3-1.3 3-3v-10A2.5 2.5 0 0 0 9 4.5Z" /><path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 2.5c-1.7 0-3-1.3-3-3" /><path d="M8.5 10.5h1.5M14 13.5h1.5M8.5 15h1" /></>,
  agent: <><rect x="5" y="7" width="14" height="11" rx="3" /><path d="M12 7V3.5" /><circle cx="12" cy="3" r="1" /><circle cx="9.2" cy="12" r="1.2" /><circle cx="14.8" cy="12" r="1.2" /><path d="M9.5 15.3h5M2.5 11v3M21.5 11v3" /></>,
  arm: <><path d="M4 20h8" /><path d="M8 20v-4l4-6 6-2" /><circle cx="8" cy="16" r="1.6" /><circle cx="12" cy="10" r="1.6" /><path d="m18 8 2.5-2M18 8l2 3" /></>,
  shield: <><path d="M12 2.8 4.5 5.8v5.4c0 4.6 3.1 8.5 7.5 10 4.4-1.5 7.5-5.4 7.5-10V5.8L12 2.8Z" /><path d="m8.8 12.2 2.2 2.2 4.4-4.6" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10.5" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><path d="M12 14.5v2.5" /></>,
  books: <><path d="M4 4.5h4v15H4zM8 4.5h4v15H8z" /><path d="m13.5 5.7 3.9-1 3.8 14.6-3.9 1z" /><path d="M4 8h4M8 16h4" /></>,
  chart: <><path d="M3.5 20.5h17" /><path d="M6.5 17v-5M11 17V8M15.5 17v-7M20 17V5" /></>,
  sigma: <><path d="M18 5H6l6.5 7L6 19h12" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" /><circle cx="12" cy="12" r="6.5" /></>,
  wrench: <><path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7" /><path d="M14.7 6.3 17.5 3.5a4 4 0 0 0-5 5" /><path d="m3.5 20.5 2-2" /></>,
  cloud: <><path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9a4.8 4.8 0 0 1-.8 9.5H7Z" /></>,
  rocket: <><path d="M13.5 4.5c3-1.8 6-2 6-2s-.2 3-2 6l-5.5 5.5-4-4 5.5-5.5Z" /><path d="M8 10 5 9.5 2.5 12l4 .8M14 16l.5 3-2.5 2.5-.8-4" /><path d="M6.5 17.5c-1.5.5-2.5 2-2.5 2.5.5 0 2-1 2.5-2.5" /><circle cx="15.5" cy="8.5" r="1.3" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" /></>,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
  branch: <><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="8" r="2" /><path d="M6 7v10M18 10c0 4-6 3.5-11 7.5" /></>,
  plug: <><path d="M9 3v4M15 3v4" /><path d="M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0V7Z" /><path d="M12 16v5" /></>,
  layers: <><path d="M12 3 2.5 8 12 13l9.5-5L12 3Z" /><path d="m2.5 12.5 9.5 5 9.5-5M2.5 16.5l9.5 5 9.5-5" /></>,
  web: <><circle cx="12" cy="12" r="2" /><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.6 5.6l5 5M13.4 13.4l5 5M18.4 5.6l-5 5M10.6 13.4l-5 5" /><path d="M7 7.5c3-2 7-2 10 0M7 16.5c3 2 7 2 10 0M7.5 7c-2 3-2 7 0 10M16.5 7c2 3 2 7 0 10" opacity=".6" /></>,
  palette: <><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 1.5-2.2-.6-1.4.4-2.8 1.9-2.8H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z" /><circle cx="7.5" cy="11" r="1.2" /><circle cx="10" cy="7" r="1.2" /><circle cx="15" cy="7.2" r="1.2" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  message: <><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" /><path d="M8 9.5h8M8 12.5h5" /></>,
  ruler: <><rect x="2.5" y="8" width="19" height="8" rx="1.5" /><path d="M6 8v3M9.5 8v4M13 8v3M16.5 8v4M20 8v3" /></>,
  flow: <><rect x="3" y="4" width="6" height="5" rx="1.2" /><rect x="15" y="4" width="6" height="5" rx="1.2" /><rect x="9" y="15" width="6" height="5" rx="1.2" /><path d="M9 6.5h6M6 9v2.5a2 2 0 0 0 2 2h1.5a1.5 1.5 0 0 1 1.5 1.5M18 9v2.5a2 2 0 0 1-2 2h-1.5A1.5 1.5 0 0 0 13 15" /></>,
  cube: <><path d="M12 2.8 20 7.2v9.6l-8 4.4-8-4.4V7.2l8-4.4Z" /><path d="m4 7.2 8 4.4 8-4.4M12 11.6v9.6" /></>,
  bolt: <><path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" /></>,
  fn: <><path d="M15.5 4.5c-2.5-.8-4 .5-4.5 3L9 19.5c-.4 2-2 2.6-4 1.8" /><path d="M7 10.5h8" /><path d="m15 14 5 5M20 14l-5 5" /></>,
  text: <><path d="M4 6V4.5h16V6M12 4.5v15M9 19.5h6" /></>,
  sparkles: <><path d="M10 3.5 11.7 8l4.3 1.8-4.3 1.7L10 16l-1.7-4.5L4 9.8 8.3 8 10 3.5Z" /><path d="M17.5 14l.9 2.2 2.1.9-2.1.8-.9 2.2-.8-2.2-2.2-.8 2.2-.9.8-2.2Z" /></>,
  puzzle: <><path d="M4 8h3.5a2 2 0 1 1 4 0H15v3.5a2 2 0 1 1 0 4V19H11.5a2 2 0 1 0-4 0H4v-3.5a2 2 0 1 0 0-4V8Z" /></>,
  speech: <><path d="M3.5 6.5a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H10l-3.5 3v-3a3 3 0 0 1-3-3v-3Z" /><path d="M19.5 10a2.5 2.5 0 0 1 1 2v3a2.5 2.5 0 0 1-2.5 2.5V20l-3-2.5h-3a2.5 2.5 0 0 1-2-1" /></>,
  plusminus: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 7v4M6 9h4M14 9h4M6.5 17.5l3-3M9.5 17.5l-3-3M14 15.2h4M14 17.8h4" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2M3 12.5h18M11 12.5v2h2v-2" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5.5 3.5-5.5 3.5v-7Z" /></>,
  container: <><path d="M3 9h18v10H3z" /><path d="M6 9v10M9 9v10M12 9v10M15 9v10M18 9v10" opacity=".7" /><path d="M7 9V5.5h10V9" /></>,
  key: <><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M16.5 6.5l2.5 2.5M14 9l2 2" /></>,
};
