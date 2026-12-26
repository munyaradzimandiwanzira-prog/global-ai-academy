/**
 * Admin: Security Watch. The master stop, a switch per stage, auto/approve mode, run now,
 * held briefings to approve, published ones to take down, and the run log. All audited.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { Dialog, PageLoader } from '@/components/ui';
import { cn } from '@/lib/utils';
import { prettyDay, Severity, type BriefListItem } from '@/features/secwatch/parts';
import type { SecWatchFlags } from '@shared/secwatch';

interface Status { flags: SecWatchFlags; briefs: BriefListItem[]; runs: { day: string; stage: string; status: string; detail: string; created_at: string }[] }
type Preview = { brief: { day: string; status: string; brief: { headline: string; summary: string; stories: { title: string; what: string }[]; posts: Record<string, string> }; problems: string[]; sources: { id: number; title: string; url: string; sourceName: string }[] } };

const STAGES: [keyof SecWatchFlags, string, string][] = [
  ['collect', 'Collect news', 'Read the security feeds each morning.'],
  ['brief', 'Write the briefing', 'Zuva writes the sourced daily briefing.'],
  ['course', 'Update the course', 'Add the day\'s lesson to the Security Watch course.'],
  ['video', 'Make the video', 'Render the narrated daily video (next phase).'],
  ['postFacebook', 'Post to Facebook', 'Reel on the Facebook Page (next phase).'],
  ['postInstagram', 'Post to Instagram', 'Story on Instagram (next phase).'],
  ['postLinkedin', 'Post to LinkedIn', 'Post on LinkedIn (next phase).'],
];

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-40', on ? 'bg-teal-600' : 'bg-black/25 dark:bg-white/25')}>
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-6' : 'left-1')} />
    </button>
  );
}

export default function SecurityAdmin() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['secwatch-admin'], queryFn: () => api.get<Status>('/api/security/admin/status'), refetchInterval: 20_000 });
  const [preview, setPreview] = useState<string | null>(null);
  const pv = useQuery({ queryKey: ['secwatch-preview', preview], queryFn: () => api.get<Preview>(`/api/security/admin/briefs/${preview}`), enabled: !!preview });
  const refresh = () => qc.invalidateQueries({ queryKey: ['secwatch-admin'] });
  const flags = useMutation({
    mutationFn: (patch: Partial<SecWatchFlags>) => api.put('/api/security/admin/flags', patch),
    onSuccess: refresh, onError: (e) => toast.error(errorMessage(e)),
  });
  const run = useMutation({
    mutationFn: () => api.post<{ status: string }>('/api/security/admin/run', {}),
    onSuccess: (r) => { toast.success(`Run finished: ${r.status}.`); refresh(); }, onError: (e) => toast.error(errorMessage(e)),
  });
  const act = useMutation({
    mutationFn: ({ day, action }: { day: string; action: 'publish' | 'unpublish' }) => api.post(`/api/security/admin/briefs/${day}/${action}`, {}),
    onSuccess: (_r, v) => { toast.success(v.action === 'publish' ? 'Published.' : 'Taken down.'); setPreview(null); refresh(); qc.invalidateQueries({ queryKey: ['sec'] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (isLoading || !data) return <PageLoader />;
  const f = data.flags;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Security Watch</h2>
          <p className="text-sm text-muted-fg">Daily briefing at 05:41 UTC (07:41 Harare). <Link to="/security" className="text-teal-600 underline">View the public pages</Link></p>
        </div>
        <button type="button" onClick={() => run.mutate()} disabled={!f.enabled || run.isPending} className="btn-outline h-10 rounded-full px-4 text-sm font-semibold disabled:opacity-50">
          {run.isPending ? 'Running… (up to a minute)' : 'Run now'}
        </button>
      </div>

      {/* Master stop */}
      <section className={cn('flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 p-5', f.enabled ? 'border-teal-600 bg-teal-50 dark:bg-teal-500/10' : 'border-red-500 bg-red-50 dark:bg-red-500/10')}>
        <div>
          <p className="font-display text-lg font-bold">{f.enabled ? 'Security Watch is running' : 'Security Watch is stopped'}</p>
          <p className="text-sm text-fg/75">{f.enabled ? 'The master switch stops every stage at once, including posts in progress.' : 'Nothing is collected, written, rendered or posted while stopped.'}</p>
        </div>
        <button type="button" onClick={() => flags.mutate({ enabled: !f.enabled })} disabled={flags.isPending}
          className={cn('h-12 rounded-full px-6 font-bold text-white', f.enabled ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-700')}>
          {f.enabled ? 'Stop everything' : 'Start Security Watch'}
        </button>
      </section>

      <section className="card p-5">
        <h3 className="font-display text-lg font-semibold">Stages</h3>
        <ul className="mt-3 divide-y divide-border">
          {STAGES.map(([k, label, help]) => (
            <li key={k} className="flex items-center justify-between gap-4 py-3">
              <div><p className="font-medium">{label}</p><p className="text-sm text-muted-fg">{help}</p></div>
              <Switch on={!!f[k]} label={label} onChange={(v) => flags.mutate({ [k]: v })} disabled={flags.isPending} />
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div><p className="font-medium">Publishing</p><p className="text-sm text-muted-fg">Approval mode holds each day for one click. Auto publishes when every check passes.</p></div>
            <div className="flex rounded-full border border-border p-1" role="group" aria-label="Publishing mode">
              {(['approve', 'auto'] as const).map((m) => (
                <button key={m} type="button" aria-pressed={f.mode === m} onClick={() => flags.mutate({ mode: m })}
                  className={cn('rounded-full px-4 py-1.5 text-sm font-semibold', f.mode === m ? 'bg-ink text-white dark:bg-gold dark:text-night' : '')}>{m === 'approve' ? 'Approve first' : 'Automatic'}</button>
              ))}
            </div>
          </li>
        </ul>
      </section>

      <section className="card p-5">
        <h3 className="font-display text-lg font-semibold">Briefings</h3>
        {!data.briefs.length && <p className="mt-2 text-sm text-muted-fg">None yet. Turn Security Watch on and press Run now, or wait for the morning run.</p>}
        <ul className="mt-3 divide-y divide-border">
          {data.briefs.map((b) => (
            <li key={b.day} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-32 font-mono text-xs text-muted-fg">{prettyDay(b.day)}</span>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', b.status === 'published' ? 'bg-teal-600 text-white' : b.status === 'held' ? 'bg-amber-400 text-night' : b.status === 'failed' ? 'bg-red-600 text-white' : 'bg-muted')}>{b.status}</span>
              {b.headline && <Severity level={b.severity} />}
              <span className="min-w-0 flex-1 basis-full sm:basis-auto sm:truncate">{b.headline || '(no briefing written)'}</span>
              {b.headline && <button type="button" onClick={() => setPreview(b.day)} className="text-sm font-semibold text-teal-600 hover:underline">Review</button>}
              {b.status === 'published' && <button type="button" onClick={() => { if (window.confirm('Take this briefing and its lesson off the site?')) act.mutate({ day: b.day, action: 'unpublish' }); }} className="text-sm font-semibold text-red-600 hover:underline">Take down</button>}
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <h3 className="font-display text-lg font-semibold">Run log</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-fg"><tr><th className="py-2 pr-3">Day</th><th className="pr-3">Stage</th><th className="pr-3">Result</th><th>Detail</th></tr></thead>
            <tbody className="divide-y divide-border">
              {data.runs.map((r, i) => (
                <tr key={i}><td className="py-2 pr-3 font-mono text-xs">{r.day}</td><td className="pr-3">{r.stage}</td>
                  <td className={cn('pr-3 font-semibold', r.status === 'failed' ? 'text-red-600' : r.status === 'held' ? 'text-amber-600' : r.status === 'ok' ? 'text-teal-600' : 'text-muted-fg')}>{r.status}</td>
                  <td className="max-w-xl text-fg/80">{r.detail}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog open={!!preview} onOpenChange={(o) => { if (!o) setPreview(null); }} wide title={pv.data ? pv.data.brief.brief.headline : 'Loading…'}>
        {pv.data && (() => {
          const b = pv.data.brief;
          return (
            <div className="space-y-4 text-sm">
              <p>{b.brief.summary}</p>
              {b.problems.length > 0 && <div className="rounded-xl bg-red-50 p-3 text-red-800 dark:bg-red-500/10 dark:text-red-300"><strong>Failed checks:</strong><ul className="list-disc pl-5">{b.problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
              <ol className="list-decimal space-y-2 pl-5">{b.brief.stories.map((s) => <li key={s.title}><strong>{s.title}</strong>: {s.what}</li>)}</ol>
              <details><summary className="cursor-pointer font-semibold">Post texts</summary>{Object.entries(b.brief.posts).map(([k, t]) => <p key={k} className="mt-2 whitespace-pre-wrap rounded-lg bg-muted p-2"><strong className="capitalize">{k}:</strong> {t}</p>)}</details>
              <details><summary className="cursor-pointer font-semibold">Sources ({b.sources.length})</summary><ul className="mt-2 space-y-1">{b.sources.map((s) => <li key={s.id}><a className="text-teal-600 underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> · {s.sourceName}</li>)}</ul></details>
              <div className="flex flex-wrap gap-2 pt-2">
                {(b.status === 'held' || b.status === 'unpublished') && !b.problems.length && <button type="button" onClick={() => act.mutate({ day: b.day, action: 'publish' })} className="btn-primary h-10 rounded-full px-5 font-semibold">Approve and publish</button>}
                <Link to={`/security/${b.day}`} className="btn-outline h-10 rounded-full px-5 font-semibold leading-10">Open the page</Link>
              </div>
            </div>
          );
        })()}
      </Dialog>
    </div>
  );
}
