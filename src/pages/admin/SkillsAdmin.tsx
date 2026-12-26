/**
 * Admin: Skills Exchange. Approve or decline skills that passed the checks, read every file and
 * finding, unlist or remove live skills, and see every alert (what was emailed and what was held back).
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { PageLoader } from '@/components/ui';
import { cn, formatDateTime } from '@/lib/utils';
import { StatusChip } from '@/features/skills/parts';
import type { Finding, Review } from '@shared/skills';

interface Version {
  id: number; slug: string; skill_status: string; version: number; status: string; reason: string; description: string; notes: string;
  files: { path: string; content: string; sha256: string }[]; findings: Finding[]; review: Review | null; created_at: string; name: string | null; email: string | null;
}
interface Queue { versions: Version[]; alerts: { id: number; kind: string; detail: string; emailed: number; created_at: string; email: string | null }[]; skills: { slug: string; status: string; downloads: number; reports: number }[] }

function VersionCard({ v, onAct, busy }: { v: Version; onAct: (id: number, action: 'approve' | 'decline', reason?: string) => void; busy: boolean }) {
  const [open, setOpen] = useState(v.status === 'pending_admin');
  const [file, setFile] = useState(v.files[0]?.path ?? '');
  const cur = v.files.find((f) => f.path === file);
  const waiting = v.status === 'pending_admin' || v.status === 'error';
  return (
    <li className={cn('rounded-2xl border bg-card p-5', waiting ? 'border-amber-400' : 'border-border')}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono font-semibold">{v.slug}</span><span className="text-sm text-muted-fg">v{v.version}</span>
        <StatusChip status={v.status} />
        {v.review && <span className="text-xs text-muted-fg">Zuva: {v.review.verdict}, risk {v.review.risk}/10</span>}
        <span className="ml-auto text-xs text-muted-fg">{v.name ?? 'deleted user'} · {v.email} · {formatDateTime(v.created_at)}</span>
      </div>
      <p className="mt-2 text-sm">{v.description}</p>
      <p className="mt-1 text-sm text-fg/70">{v.reason}</p>
      <button type="button" onClick={() => setOpen(!open)} className="mt-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400">{open ? 'Hide details' : 'Show files and findings'}</button>
      {open && (
        <div className="mt-4 space-y-4">
          {v.review && <div className="rounded-xl bg-muted/70 p-3 text-sm"><p><strong>Purpose:</strong> {v.review.purpose}</p><p className="mt-1">{v.review.summary}</p>
            {v.review.manipulationAttempt && <p className="mt-1 font-semibold text-red-600">Zuva found an attempt to manipulate the review.</p>}
            {v.review.findings.length > 0 && <ul className="mt-1 list-disc pl-5">{v.review.findings.map((f, i) => <li key={i}>[{f.severity}] <code>{f.file}</code>: {f.issue}</li>)}</ul>}</div>}
          {v.findings.length > 0 && <ul className="space-y-1 text-sm">{v.findings.map((f, i) => (
            <li key={i} className={cn('rounded-lg p-2', f.severity === 'block' ? 'bg-red-50 dark:bg-red-500/10' : 'bg-amber-50 dark:bg-amber-500/10')}>
              <strong>{f.severity} · {f.rule}</strong> · <code>{f.file}:{f.line}</code><span className="block break-all font-mono text-xs text-fg/70">{f.excerpt}</span></li>))}</ul>}
          {v.notes && <div className="rounded-xl border border-dashed border-border p-3 text-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted-fg">Uploader's note (untrusted)</p><p className="mt-1 whitespace-pre-wrap">{v.notes}</p></div>}
          <div className="overflow-hidden rounded-xl border border-border">
            <div className="flex gap-1 overflow-x-auto bg-muted/60 p-2">{v.files.map((f) => (
              <button key={f.path} type="button" onClick={() => setFile(f.path)} className={cn('shrink-0 rounded-md px-2.5 py-1 font-mono text-xs', f.path === file ? 'bg-card font-semibold' : '')}>{f.path}</button>))}</div>
            <pre className="max-h-96 overflow-auto bg-[#0B0F14] p-3 text-xs text-[#E6E1D6]"><code>{cur?.content}</code></pre>
          </div>
          {waiting && (
            <div className="flex flex-wrap gap-2">
              {v.status === 'pending_admin' && <button type="button" disabled={busy} onClick={() => onAct(v.id, 'approve')} className="btn-primary h-10 rounded-full px-5 font-semibold">Approve and publish</button>}
              <button type="button" disabled={busy} onClick={() => { const r = window.prompt('Reason for declining (shown to the uploader):', ''); if (r !== null) onAct(v.id, 'decline', r); }} className="h-10 rounded-full border border-red-500 px-5 font-semibold text-red-600">Decline</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function SkillsAdmin() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['skills-admin'], queryFn: () => api.get<Queue>('/api/skills/admin/queue'), refetchInterval: 30_000 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['skills-admin'] }); qc.invalidateQueries({ queryKey: ['skills'] }); };
  const act = useMutation({
    mutationFn: ({ id, action, reason }: { id: number; action: 'approve' | 'decline'; reason?: string }) => api.post(`/api/skills/admin/versions/${id}/${action}`, action === 'decline' ? { reason: reason ?? '' } : {}),
    onSuccess: (_r, v) => { toast.success(v.action === 'approve' ? 'Published to the exchange.' : 'Declined.'); refresh(); }, onError: (e) => toast.error(errorMessage(e)),
  });
  const status = useMutation({
    mutationFn: ({ slug, s }: { slug: string; s: 'live' | 'unlisted' | 'removed' }) => api.post(`/api/skills/admin/skills/${slug}/status`, { status: s }),
    onSuccess: () => { toast.success('Updated.'); refresh(); }, onError: (e) => toast.error(errorMessage(e)),
  });
  if (isLoading || !data) return <PageLoader />;
  const waiting = data.versions.filter((v) => v.status === 'pending_admin' || v.status === 'error');
  const rest = data.versions.filter((v) => !waiting.includes(v));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Skills Exchange</h2>
        <p className="text-sm text-muted-fg">{waiting.length} waiting · {data.alerts.length} recent alerts · <Link to="/skills" className="text-teal-600 underline">View the exchange</Link></p>
      </div>

      <section>
        <h3 className="font-display text-lg font-semibold">Waiting for you</h3>
        {!waiting.length && <p className="mt-2 text-sm text-muted-fg">Nothing waiting.</p>}
        <ul className="mt-3 space-y-3">{waiting.map((v) => <VersionCard key={v.id} v={v} busy={act.isPending} onAct={(id, action, reason) => act.mutate({ id, action, reason })} />)}</ul>
      </section>

      <section className="card p-5">
        <h3 className="font-display text-lg font-semibold">Alerts</h3>
        <p className="text-sm text-muted-fg">Attacks, attempts to talk the reviewer round, and reports. At most 12 are emailed an hour; the rest wait here.</p>
        {!data.alerts.length && <p className="mt-2 text-sm text-muted-fg">No alerts.</p>}
        <ul className="mt-3 divide-y divide-border">{data.alerts.map((a) => (
          <li key={a.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{a.kind.replace(/_/g, ' ')}</span><span className="text-muted-fg">{a.email}</span><span className="text-xs text-muted-fg">{formatDateTime(a.created_at)}{a.emailed ? ' · emailed' : ' · not emailed'}</span></div>
            <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-xs text-fg/80">{a.detail}</pre>
          </li>))}</ul>
      </section>

      <section className="card p-5">
        <h3 className="font-display text-lg font-semibold">Published skills</h3>
        {!data.skills.length && <p className="mt-2 text-sm text-muted-fg">None yet.</p>}
        <ul className="mt-3 divide-y divide-border">{data.skills.map((s) => (
          <li key={s.slug} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <Link to={`/skills/${s.slug}`} className="font-mono font-semibold hover:underline">{s.slug}</Link>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{s.status}</span>
            <span className="text-muted-fg">{s.downloads} downloads</span>
            {s.reports > 0 && <span className="font-semibold text-red-600">{s.reports} report{s.reports > 1 ? 's' : ''}</span>}
            <span className="ml-auto flex gap-3">
              {s.status !== 'live' && s.status !== 'removed' && <button type="button" onClick={() => status.mutate({ slug: s.slug, s: 'live' })} className="font-semibold text-teal-600 hover:underline">Relist</button>}
              {s.status === 'live' && <button type="button" onClick={() => status.mutate({ slug: s.slug, s: 'unlisted' })} className="font-semibold text-amber-600 hover:underline">Unlist</button>}
              {s.status !== 'removed' && <button type="button" onClick={() => { if (window.confirm(`Remove ${s.slug} for good? The name can't be uploaded again.`)) status.mutate({ slug: s.slug, s: 'removed' }); }} className="font-semibold text-red-600 hover:underline">Remove</button>}
            </span>
          </li>))}</ul>
      </section>

      {rest.length > 0 && (
        <section>
          <h3 className="font-display text-lg font-semibold">History</h3>
          <ul className="mt-3 space-y-3">{rest.map((v) => <VersionCard key={v.id} v={v} busy={act.isPending} onAct={(id, action, reason) => act.mutate({ id, action, reason })} />)}</ul>
        </section>
      )}
    </div>
  );
}
