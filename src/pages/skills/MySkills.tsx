import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';
import { ButtonLink, PageLoader } from '@/components/ui';
import { StatusChip, useMySkills } from '@/features/skills/parts';
import { useAuth } from '@/lib/auth';
import { formatDateTime } from '@/lib/utils';

export default function MySkills() {
  const { user } = useAuth();
  const { data, isLoading } = useMySkills(!!user);
  useEffect(() => { document.title = 'Your uploads | Skills Exchange'; return () => { document.title = 'Global AI Academy'; }; }, []);
  if (isLoading) return <PageLoader />;
  return (
    <div className="container max-w-4xl py-10">
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400"><Link to="/skills" className="hover:underline">Skills Exchange</Link> // your uploads</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Your uploads</h1>
        <ButtonLink to="/skills/submit" endIcon={<ArrowRight />}>Share a skill</ButtonLink>
      </div>
      {!data?.items.length && <p className="mt-8 text-muted-fg">You haven't uploaded a skill yet.</p>}
      <ul className="mt-6 space-y-4">
        {data?.items.map((s) => (
          <li key={s.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono font-semibold">{s.name}</span><span className="text-sm text-muted-fg">v{s.version}</span>
              <StatusChip status={s.status} />
              <span className="ml-auto text-xs text-muted-fg">{formatDateTime(s.createdAt)}</span>
            </div>
            <p className="mt-2 text-sm text-fg/80">{s.reason}</p>
            {s.findings.filter((f) => f.severity === 'block').length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-red-700 dark:text-red-300">
                {s.findings.filter((f) => f.severity === 'block').map((f, i) => <li key={i}>{f.why} <span className="font-mono text-xs">({f.file}:{f.line})</span></li>)}
              </ul>
            )}
            {s.status === 'approved' && <Link to={`/skills/${s.slug}`} className="mt-2 inline-block text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400">View it on the exchange</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
