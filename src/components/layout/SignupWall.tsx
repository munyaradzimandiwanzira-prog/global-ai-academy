import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { countWallShown } from '@/lib/traffic';
import { PageLoader } from '@/components/ui';
import { LogoMark } from '@/components/ui/Logo';
import { BarChart, Brain, Check, Save } from '@/components/icons';

/**
 * Pages that need a free account. Signed-out visitors see the sign-up wall in place of the page
 * (the address stays the same), and come straight back to it after signing up or in.
 */
export function RequireAccount() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <SignupWall />;
  return <Outlet />;
}

const REASONS = [
  {
    icon: Save,
    title: 'Your work is saved',
    text: 'Progress, XP, streaks, projects and certificates are kept in your account and follow you from phone to laptop.',
  },
  {
    icon: Brain,
    title: 'Zuva gets to know you',
    text: 'Your AI tutor remembers what you have learned and where you got stuck, so its help fits you.',
  },
  {
    icon: BarChart,
    title: 'You help us build a better school',
    text: 'We look at which lessons and pages learners use, how long they spend and where they get stuck, so we can fix hard lessons and build more of what helps. This stays inside Global AI Academy: it is never sold or used for advertising.',
  },
];

export function SignupWall() {
  const { pathname, search } = useLocation();
  const next = encodeURIComponent(pathname + search);
  const young = /^\/(kids|cambridge)/.test(pathname);
  useEffect(() => { countWallShown(pathname); }, [pathname]);

  return (
    <div className="container flex min-h-[calc(100vh-101px)] items-center justify-center py-10">
      <section className="w-full max-w-xl" aria-labelledby="wall-heading">
        <Link to="/" aria-label="Global AI Academy home"><LogoMark className="h-11 w-11" /></Link>
        <h1 id="wall-heading" className="mt-5 text-3xl font-bold">Create a free account to continue</h1>
        <p className="mt-2 text-muted-fg">
          {young
            ? 'Learners need a free account to play and learn here. If you are under 18, ask a parent or guardian to set it up with you.'
            : 'Lessons, games, tools and Zuva are open to everyone with a free account. It takes under a minute, and no card is needed.'}
        </p>

        <ul className="mt-7 space-y-4">
          {REASONS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal-700 dark:text-teal-300"><Icon className="h-5 w-5" /></span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-muted-fg">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to={`/signup?next=${next}`} className="btn-primary btn-lg w-full justify-center sm:w-auto sm:flex-1">Create free account</Link>
          <Link to={`/login?next=${next}`} className="btn-outline btn-lg w-full justify-center sm:w-auto sm:flex-1">I already have an account</Link>
        </div>
        <p className="mt-4 text-sm text-muted-fg">
          <Check className="mr-1.5 inline h-4 w-4 align-[-3px] text-teal-600" />
          Free plan stays free. Read how we use data in our <Link to="/privacy" className="font-medium text-teal-600 underline">privacy policy</Link>.
        </p>
      </section>
    </div>
  );
}
