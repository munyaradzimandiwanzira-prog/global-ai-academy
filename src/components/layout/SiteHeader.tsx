import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, X, Moon, Sun, ChevronDown, LayoutDashboard, LogOut, Settings, GraduationCap, Shield, Award, BookOpenCheck, FolderCode, Rocket, MaterialIcon } from '@/components/icons';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui';
import { SearchDialog } from './SearchDialog';
import { CategoryBar } from './CategoryBar';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '@/lib/auth';
import { ROLE_HOME } from '@shared/rbac';
import { PLANS } from '@shared/config';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/theme';

/** Practice tools, with a line each so a newcomer knows what they are before clicking. */
const PRACTICE_LINKS: [string, string, string][] = [
  ['/start', 'Where to start', 'Four questions, then the right first track for you'],
  ['/exercises', 'Exercises', 'Fill in the blanks for every chapter'],
  ['/quiz', 'Quizzes', 'Check what you remember, track by track'],
  ['/challenges', 'Code challenges', 'Real tests run on your code, plus a weekly challenge'],
  ['/reference', 'References', 'Look up any function, tag or command'],
  ['/compiler/python', 'Online editors', 'Write and run code with nothing to install'],
  ['/lab', 'Graph Lab', 'Work placements: tickets from a real-looking company'],
  ['/certificates', 'Get certified', 'Pass an exam and share your certificate'],
];

/**
 * The header's one dropdown. Tracks live in the learning menu underneath, so this lists the ways
 * to practise and prove skills instead of repeating every track.
 */
function PracticeMenu({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-x-0 top-full z-40 border-b border-border bg-card shadow-float">
      <ul className="container grid gap-x-6 gap-y-1 py-6 sm:grid-cols-2 lg:grid-cols-4">
        {PRACTICE_LINKS.map(([to, label, blurb]) => (
          <li key={to}>
            <Link to={to} onClick={onClose} className="group block rounded-lg px-3 py-2.5 hover:bg-muted">
              <span className="block font-semibold group-hover:text-teal-600 dark:group-hover:text-teal-400">{label}</span>
              <span className="block text-[13px] text-muted-fg">{blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  if (!user) return null;
  const item = 'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-muted';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full p-0.5 pr-2 hover:bg-muted" aria-expanded={open} aria-haspopup="menu" aria-label={`Account menu for ${user.name}`}>
        <Avatar name={user.name} color={user.avatarColor} size={32} />
        <ChevronDown className="h-4 w-4 text-muted-fg" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl bg-card p-2 shadow-float" onClick={() => setOpen(false)}>
          <div className="border-b border-border px-3 pb-2.5 pt-1">
            <div className="truncate font-semibold">{user.name}</div>
            <div className="truncate text-xs text-muted-fg">{user.email}</div>
            <div className="mt-1.5 flex gap-1.5">
              <span className="chip bg-gold-100 text-gold-700">{PLANS[user.plan].name}</span>
              <span className="chip bg-muted capitalize">{user.role}</span>
            </div>
          </div>
          <div className="pt-1.5">
            <Link to="/dashboard" className={item}><LayoutDashboard className="h-4 w-4" /> My learning</Link>
            {user.role !== 'student' && <Link to="/teach" className={item}><GraduationCap className="h-4 w-4" /> Teaching</Link>}
            {user.role === 'admin' && <Link to="/admin" className={item}><Shield className="h-4 w-4" /> Administration</Link>}
            <Link to="/tests" className={item}><MaterialIcon name="quiz" className="text-[16px]" /> Tests and homework</Link>
            <Link to="/my-courses" className={item}><MaterialIcon name="menu_book" className="text-[16px]" /> Courses from teachers</Link>
            <Link to="/inbox" className={item}><MaterialIcon name="campaign" className="text-[16px]" /> Messages</Link>
            {user.role === 'student' && <Link to="/teachers" className={item}><GraduationCap className="h-4 w-4" /> Teach with us</Link>}
            <Link to="/classes" className={item}><BookOpenCheck className="h-4 w-4" /> Classes</Link>
            <Link to="/projects" className={item}><FolderCode className="h-4 w-4" /> My projects</Link>
            <Link to="/capstone" className={item}><Rocket className="h-4 w-4" /> Capstone</Link>
            <Link to="/certificates" className={item}><Award className="h-4 w-4" /> Certificates</Link>
            <Link to="/settings" className={item}><Settings className="h-4 w-4" /> Settings</Link>
            <button onClick={async () => { await logout(); navigate('/'); }} className={cn(item, 'w-full text-left text-red-700 dark:text-red-300')}><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const location = useLocation();

  useEffect(() => { setMenu(false); setMobile(false); }, [location.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); }
      if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement).isContentEditable)) { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navLink = ({ isActive }: { isActive: boolean }) => cn('whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted', isActive && 'text-teal-600 dark:text-teal-400');

  // On phones only the slim top bar stays pinned; the learning-paths bar scrolls away with the
  // page so lessons keep most of the screen. From md up the whole header stays pinned.
  return (
    <>
    <header className="sticky top-0 z-40">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">Skip to content</a>
      <div className="relative border-b border-border bg-card">
        <div className="container flex h-16 items-center gap-3">
          <Link to="/" aria-label="Global AI Academy home" className="mr-2 shrink-0"><Logo className="hidden sm:flex" /><Logo compact className="sm:hidden" /></Link>
          <nav className="hidden items-center lg:flex" aria-label="Main">
            <button onClick={() => setMenu((m) => !m)} className={cn('flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted', menu && 'bg-muted')} aria-expanded={menu}>
              Practise <ChevronDown className={cn('h-4 w-4 transition-transform', menu && 'rotate-180')} />
            </button>
            <NavLink to="/playground" className={navLink}>Playground</NavLink>
            <NavLink to="/careers" className={navLink}>Careers</NavLink>
            <NavLink to="/pricing" className={navLink}>Plans</NavLink>
            <NavLink to="/teachers" className={navLink}>For teachers</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setSearchOpen(true)} className="flex h-11 items-center gap-2 rounded-full bg-granite-100 px-3 text-sm text-fg/70 transition-colors hover:bg-granite-200 dark:bg-night-700 2xl:w-52 2xl:px-4" aria-label="Search (Ctrl+K)">
              <Search className="h-4 w-4" /> <span className="hidden whitespace-nowrap 2xl:inline">Search lessons…</span>
              <kbd className="ml-auto hidden whitespace-nowrap font-sans text-xs text-fg/50 2xl:inline">Ctrl K</kbd>
            </button>
            <button onClick={toggle} className="btn-icon text-fg/70 hover:bg-fg/[.07] hover:text-fg" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {user ? (
              <>
                <Link to={ROLE_HOME[user.role]} className="btn-outline btn-sm hidden sm:inline-flex">{user.role === 'student' ? 'My learning' : user.role === 'teacher' ? 'Teaching' : 'Admin'}</Link>
                <NotificationBell />
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
                <Link to="/signup" className="btn-primary btn-sm">Join free</Link>
              </>
            )}
            <button onClick={() => setMobile((m) => !m)} className="grid min-h-11 min-w-11 place-items-center rounded-full hover:bg-muted lg:hidden" aria-label="Open menu" aria-expanded={mobile}>
              {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menu && <PracticeMenu onClose={() => setMenu(false)} />}
        {mobile && (
          <nav className="border-t border-border bg-card lg:hidden" aria-label="Mobile">
            <div className="container grid gap-1 py-3 text-sm">
              {[['/', 'Home'], ['/start', 'Where to start'], ['/courses', 'All courses'], ['/cambridge', 'Cambridge courses'], ['/languages', 'Chinese ⇄ English'], ['/reference', 'References'], ['/exercises', 'Exercises'], ['/quiz', 'Quizzes'], ['/challenges', 'Code challenges'], ['/lab', 'Graph Lab'], ['/papers', 'Papers of the day'], ['/playground', 'Playground'], ['/careers', 'Career paths'], ['/kids', 'Kids Zone'], ['/pricing', 'Plans'], ['/teachers', 'For teachers'], ['/leaderboard', 'Leaderboard'], ['/contact', 'Contact']].map(([to, label]) => (
                <Link key={to} to={to!} className="rounded-md px-3 py-2.5 hover:bg-muted">{label}</Link>
              ))}
              {!user && <Link to="/login" className="rounded-md px-3 py-2.5 font-semibold hover:bg-muted">Sign in</Link>}
            </div>
          </nav>
        )}
      </div>
      <div className="hidden md:block"><CategoryBar /></div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
    </>
  );
}
