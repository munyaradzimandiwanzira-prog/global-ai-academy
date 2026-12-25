import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Code2, Download, ShieldAlert } from '@/components/icons';
import { ButtonLink, PageLoader, Textarea } from '@/components/ui';
import { HudFrame } from '@/features/papers/parts';
import { shortHash, useSkill, VerifiedBadge } from '@/features/skills/parts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn, formatDate } from '@/lib/utils';
import { CATEGORY_LABEL, isScript } from '@shared/skills';

export default function SkillPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const { data, isLoading, error } = useSkill(slug);
  const [file, setFile] = useState('SKILL.md');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => { if (data) document.title = `${data.skill.name} | Skills Exchange`; return () => { document.title = 'Global AI Academy'; }; }, [data]);

  if (isLoading) return <PageLoader />;
  if (error || !data) return (
    <div className="container py-20 text-center">
      <h1 className="font-display text-3xl font-bold">Skill not found</h1>
      <p className="mt-2 text-muted-fg">It may have been removed, or it hasn't been approved yet.</p>
      <ButtonLink to="/skills" className="mt-6">Browse the exchange</ButtonLink>
    </div>
  );
  const s = data.skill;
  const current = s.files.find((f) => f.path === file) ?? s.files[0]!;
  const report = async () => {
    try { await api.post(`/api/skills/${s.slug}/report`, { reason }); setSent(true); setReporting(false); toast.success('Thank you. An admin will look at it.'); }
    catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[#07090D] py-12 text-[#F5F0E6] md:py-16">
        <HudFrame />
        <div className="container max-w-5xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4A64A]"><Link to="/skills" className="hover:underline">Skills Exchange</Link> // {CATEGORY_LABEL[s.category]}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h1 className="break-all font-mono text-3xl font-bold md:text-5xl">{s.name}</h1>
            <VerifiedBadge />
          </div>
          <p className="mt-5 max-w-3xl text-lg text-white/80">{s.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-white/60">
            <span>by {s.author}</span><span>v{s.version}</span><span>checked {formatDate(s.verifiedAt)}</span><span>{s.downloads} downloads</span>
            <span title={s.bundleSha256}>fingerprint {shortHash(s.bundleSha256)}</span>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`/api/skills/${s.slug}/download`} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#D4A64A] px-6 font-semibold text-night hover:brightness-105"><Download /> Download v{s.version}</a>
            <a href="#files" className="inline-flex h-12 items-center rounded-full border border-white/40 px-6 font-semibold hover:bg-white/10">Read the files first</a>
          </div>
        </div>
      </section>

      <div className="container grid max-w-5xl gap-8 py-10 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-8">
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-bold">Safety report</h2>
            <p className="mt-3"><strong>What it really does:</strong> {s.review.purpose}</p>
            <p className="mt-2 text-fg/80">{s.review.summary}</p>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-teal-100 px-3 py-1 font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">Risk {s.review.risk}/10</span>
              <span className="rounded-full bg-muted px-3 py-1">{s.fileCount} files{s.hasScripts ? ', includes scripts' : ', instructions only'}</span>
            </div>
            {s.review.warnings.length > 0 && (
              <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <p className="font-semibold">Things to know (checked and allowed):</p>
                <ul className="mt-1 list-disc pl-5">{s.review.warnings.map((w, i) => <li key={i}><code>{w.file}</code>: {w.why}</li>)}</ul>
              </div>
            )}
          </section>

          <section id="files" className="scroll-mt-28">
            <h2 className="font-display text-xl font-bold">Every file, exactly as checked</h2>
            <div className="mt-4 overflow-hidden rounded-2xl border border-border">
              <div className="flex gap-1 overflow-x-auto border-b border-border bg-muted/60 p-2" role="tablist" aria-label="Files">
                {s.files.map((f) => (
                  <button key={f.path} type="button" role="tab" aria-selected={f.path === current.path} onClick={() => setFile(f.path)}
                    className={cn('inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 font-mono text-xs', f.path === current.path ? 'bg-card font-semibold shadow-sm' : 'hover:bg-card/60')}>
                    {isScript(f.path) && <Code2 className="text-[13px]" />}{f.path}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2 font-mono text-[11px] text-muted-fg">
                <span className="truncate">{current.path}</span><span title={current.sha256}>sha256 {shortHash(current.sha256)}</span>
              </div>
              <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap break-words bg-[#0B0F14] p-4 text-[13px] leading-relaxed text-[#E6E1D6]"><code>{current.content}</code></pre>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 text-sm">
            <h2 className="font-display text-lg font-bold">Install it</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-fg/85">
              <li>Download the zip and open it. Read SKILL.md and any scripts.</li>
              <li><strong>Claude app:</strong> add the zip in the Skills section of its settings.</li>
              <li><strong>Claude Code:</strong> put the <code>{s.slug}</code> folder in <code>~/.claude/skills/</code>.</li>
              <li>Keep your tool's permission prompts on.</li>
            </ol>
            <p className="mt-3 text-xs text-muted-fg">SKURU-VERIFIED.json in the zip lists each file's fingerprint. If a file doesn't match, don't use it.</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 text-sm">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><ShieldAlert className="text-red-600" /> Something wrong?</h2>
            {sent ? <p className="mt-2 text-fg/80">Reported. Thank you.</p> : !user ? (
              <p className="mt-2 text-fg/80"><Link to={`/login?next=/skills/${s.slug}`} className="text-teal-700 underline dark:text-teal-400">Sign in</Link> to report this skill.</p>
            ) : reporting ? (
              <div className="mt-3 space-y-2">
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={4} placeholder="What looks unsafe or wrong?" aria-label="Report reason" />
                <button type="button" onClick={report} disabled={reason.trim().length < 10} className="btn-primary h-10 w-full rounded-full font-semibold disabled:opacity-50">Send report</button>
              </div>
            ) : (
              <button type="button" onClick={() => setReporting(true)} className="mt-3 h-10 w-full rounded-full border border-border font-semibold hover:bg-muted">Report this skill</button>
            )}
          </div>
          <ButtonLink to="/learn/agentic-security" variant="outlined" className="w-full" endIcon={<ArrowRight />}>Learn agentic AI security</ButtonLink>
        </aside>
      </div>
    </div>
  );
}
