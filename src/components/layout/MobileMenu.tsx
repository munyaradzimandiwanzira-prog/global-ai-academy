import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, MaterialIcon, Search } from '@/components/icons';
import { useAuth } from '@/lib/auth';
import { ROLE_HOME } from '@shared/rbac';
import { cn } from '@/lib/utils';

/** Four places most phone visitors want, as big colourful tiles. */
const TILES = [
  { to: '/courses', title: 'All courses', text: 'Code, AI, Cambridge', symbol: 'school', tone: 'bg-[#23807F] text-white' },
  { to: '/kids', title: 'Kids Zone', text: '18 games to play', symbol: 'extension', tone: 'bg-[#FFD25E] text-[#142B52]' },
  { to: '/playground', title: 'Playground', text: 'Run code now', symbol: 'terminal', tone: 'bg-[#7A4FB8] text-white' },
  { to: '/papers', title: 'Papers of the day', text: 'Reviewed by Zuva', symbol: 'article', tone: 'bg-[#142B52] text-white' },
] as const;

/** Everything else, in three short groups that open on tap. */
const GROUPS: { title: string; links: [string, string][] }[] = [
  { title: 'Learn', links: [['/start', 'Where to start'], ['/cambridge', 'Cambridge courses'], ['/languages', 'Chinese ⇄ English'], ['/careers', 'Career paths'], ['/tutorials', 'All tutorials']] },
  { title: 'Practise', links: [['/exercises', 'Exercises'], ['/quiz', 'Quizzes'], ['/challenges', 'Code challenges'], ['/reference', 'References'], ['/compiler/python', 'Online editors'], ['/lab', 'Graph Lab'], ['/security', 'Security Watch'], ['/skills', 'Skills Exchange'], ['/certificates', 'Get certified']] },
  { title: 'Academy', links: [['/pricing', 'Plans'], ['/teachers', 'For teachers'], ['/classes', 'Classrooms'], ['/leaderboard', 'Leaderboard'], ['/contact', 'Contact']] },
];

/**
 * The phone menu: a full-height panel under the top bar that scrolls on its own (the page behind
 * is locked), so the last link is always reachable. Tiles first, groups below, sign-in pinned at
 * the bottom. Escape closes it and focus goes back to the menu button.
 */
export function MobileMenu({ onClose, onSearch, returnFocus }: { onClose: () => void; onSearch: () => void; returnFocus?: HTMLElement | null }) {
  const { user } = useAuth();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { html.style.overflow = prev; window.removeEventListener('keydown', onKey); returnFocus?.focus(); };
  }, [onClose, returnFocus]);

  return (
    <div ref={panel} id="mobile-menu" className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col glass-thick !rounded-none !border-0 animate-menu-drop motion-reduce:animate-none lg:hidden">
      <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain">
        <div className="container space-y-6 py-5">
          <button type="button" onClick={() => { onClose(); onSearch(); }} className="flex h-12 w-full items-center gap-3 rounded-full bg-granite-100 px-4 text-left text-[15px] text-fg/70 dark:bg-night-700">
            <Search className="text-[20px]" /> Search lessons, courses, games…
          </button>

          <ul className="grid grid-cols-2 gap-3">
            {TILES.map((t) => (
              <li key={t.to}>
                <Link to={t.to} onClick={onClose} className={cn('flex h-full min-h-[104px] flex-col justify-between rounded-2xl p-4 shadow-sm transition active:scale-[.98]', t.tone)}>
                  <MaterialIcon name={t.symbol} className="text-[28px]" />
                  <span>
                    <span className="block font-display text-[17px] font-bold leading-tight">{t.title}</span>
                    <span className="block text-[13px] opacity-80">{t.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
            {GROUPS.map((g) => (
              <details key={g.title} className="group">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {g.title}
                  <span className="flex items-center gap-2 text-sm font-normal text-muted-fg">{g.links.length}<ChevronDown className="text-[20px] transition-transform group-open:rotate-180 motion-reduce:transition-none" /></span>
                </summary>
                <ul className="grid grid-cols-2 gap-1 px-2 pb-3">
                  {g.links.map(([to, label]) => (
                    <li key={to}><Link to={to} onClick={onClose} className="block rounded-lg px-3 py-2.5 text-[15px] hover:bg-muted">{label}</Link></li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          <Link to="/" onClick={onClose} className="block px-1 text-sm text-muted-fg underline-offset-4 hover:underline">Back to the home page</Link>
        </div>
      </nav>

      <div className="border-t border-border bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        {user ? (
          <Link to={ROLE_HOME[user.role]} onClick={onClose} className="btn-primary flex h-12 w-full items-center justify-center rounded-full text-[15px]">
            {user.role === 'student' ? 'My learning' : user.role === 'teacher' ? 'Teaching' : 'Admin'}
          </Link>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Link to="/login" onClick={onClose} className="btn-outline flex h-12 items-center justify-center rounded-full text-[15px]">Sign in</Link>
            <Link to="/signup" onClick={onClose} className="btn-primary flex h-12 items-center justify-center rounded-full text-[15px]">Join free</Link>
          </div>
        )}
      </div>
    </div>
  );
}
