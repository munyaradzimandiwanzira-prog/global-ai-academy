import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { unzipSync } from 'fflate';
import { toast } from 'sonner';
import { ArrowRight, Code2, ShieldCheck, ShieldX } from '@/components/icons';
import { ButtonLink, Field, Select, Textarea } from '@/components/ui';
import { StatusChip } from '@/features/skills/parts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { CATEGORY_LABEL, isScript, LIMITS, SKILL_CATEGORIES, type Finding, type Review, type SkillCategory, type SkillFile } from '@shared/skills';

interface Result { slug: string; version: number; status: string; reason: string; findings: Finding[]; review: Review | null }

const strict = new TextDecoder('utf-8', { fatal: true });
const skipped = (p: string) => p.split('/').some((s) => s.startsWith('.') || s === '__MACOSX') || /(^|\/)(Thumbs\.db|desktop\.ini)$/i.test(p);

/** Drops one shared top folder ("my-skill/SKILL.md" → "SKILL.md"). */
function strip(files: SkillFile[]) {
  const tops = new Set(files.map((f) => f.path.split('/')[0]));
  if (tops.size === 1 && files.every((f) => f.path.includes('/'))) return files.map((f) => ({ ...f, path: f.path.split('/').slice(1).join('/') }));
  return files;
}

/** Reads an uploaded zip safely: size checked before and during unpacking, so a zip bomb can't freeze the page. */
function readZip(buf: Uint8Array): { files: SkillFile[]; notes: string[] } {
  const notes: string[] = [];
  let count = 0, total = 0;
  const out = unzipSync(buf, {
    filter: (f) => {
      if (f.name.endsWith('/') || skipped(f.name)) return false;
      count++; total += f.originalSize;
      if (count > LIMITS.files || f.originalSize > LIMITS.fileBytes || total > LIMITS.totalBytes) throw new Error(`The zip is too big: at most ${LIMITS.files} files, ${LIMITS.fileBytes / 1000} KB each and ${LIMITS.totalBytes / 1000} KB in total.`);
      return true;
    },
  });
  const files: SkillFile[] = [];
  for (const [path, data] of Object.entries(out)) {
    try { files.push({ path, content: strict.decode(data) }); }
    catch { notes.push(`${path} is not a text file and was left out.`); }
  }
  return { files: strip(files), notes };
}

export default function SubmitSkill() {
  const { user } = useAuth();
  const [files, setFiles] = useState<SkillFile[]>([]);
  const [readNotes, setReadNotes] = useState<string[]>([]);
  const [category, setCategory] = useState<SkillCategory>('coding');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [drag, setDrag] = useState(false);
  const zipRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  useEffect(() => { dirRef.current?.setAttribute('webkitdirectory', ''); document.title = 'Share a skill | Skills Exchange'; return () => { document.title = 'Global AI Academy'; }; }, []);

  const load = async (list: FileList | File[]) => {
    setResult(null);
    const arr = [...list];
    try {
      if (arr.length === 1 && /\.zip$/i.test(arr[0]!.name)) {
        if (arr[0]!.size > 2_000_000) throw new Error('The zip is larger than 2 MB.');
        const r = readZip(new Uint8Array(await arr[0]!.arrayBuffer()));
        setFiles(r.files); setReadNotes(r.notes); return;
      }
      const picked = arr.map((f) => ({ f, path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name })).filter((x) => !skipped(x.path));
      if (picked.length > LIMITS.files) throw new Error(`A skill can have at most ${LIMITS.files} files.`);
      const out: SkillFile[] = []; const n: string[] = [];
      for (const { f, path } of picked) {
        if (f.size > LIMITS.fileBytes) { n.push(`${path} is larger than ${LIMITS.fileBytes / 1000} KB and was left out.`); continue; }
        try { out.push({ path, content: strict.decode(new Uint8Array(await f.arrayBuffer())) }); } catch { n.push(`${path} is not a text file and was left out.`); }
      }
      setFiles(strip(out)); setReadNotes(n);
    } catch (e) { setFiles([]); toast.error(errorMessage(e)); }
  };

  const submit = async () => {
    setBusy(true);
    try { setResult(await api.post<Result>('/api/skills/submit', { category, notes, files })); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  };

  if (!user) return (
    <div className="container max-w-xl py-20 text-center">
      <h1 className="font-display text-3xl font-bold">Share a skill</h1>
      <p className="mt-3 text-muted-fg">Sign in to upload. You need a confirmed email and two-step sign-in, so every skill on the exchange has an accountable author.</p>
      <ButtonLink to="/login?next=/skills/submit" className="mt-6">Sign in</ButtonLink>
    </div>
  );
  const blocked = !user.emailVerified || (!user.mfaEnabled && user.role !== 'admin');
  const hasSkill = files.some((f) => f.path === 'SKILL.md');
  const bytes = files.reduce((n, f) => n + new TextEncoder().encode(f.content).length, 0);

  return (
    <div className="container max-w-4xl py-10">
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400"><Link to="/skills" className="hover:underline">Skills Exchange</Link> // share a skill</p>
      <h1 className="mt-2 font-display text-3xl font-bold md:text-4xl">Share a skill</h1>
      <p className="mt-3 max-w-2xl text-fg/80">Upload a skill folder or zip with SKILL.md at the top. Fixed safety rules check it first, then Zuva reads every file, then an admin approves it. Scripts are allowed, but they must work offline on the user's own files.</p>

      {blocked && (
        <div className="mt-6 rounded-2xl border border-amber-400 bg-amber-50 p-5 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="font-semibold">Before you can upload</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {!user.emailVerified && <li>Confirm your email address (check your inbox).</li>}
            {!user.mfaEnabled && <li>Turn on two-step sign-in in <Link to="/settings" className="underline">Settings</Link>.</li>}
          </ul>
        </div>
      )}

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void load(e.dataTransfer.files); }}
        className={cn('mt-8 rounded-3xl border-2 border-dashed p-8 text-center transition', drag ? 'border-teal-600 bg-teal-50 dark:bg-teal-500/10' : 'border-border bg-card')}
      >
        <p className="font-display text-lg font-bold">Drop a .zip here</p>
        <p className="mt-1 text-sm text-muted-fg">Text files only: up to {LIMITS.files} files, {LIMITS.totalBytes / 1000} KB in total. Hidden files are left out.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => zipRef.current?.click()} className="btn-primary h-11 rounded-full px-5 font-semibold">Choose a zip</button>
          <button type="button" onClick={() => dirRef.current?.click()} className="btn-outline h-11 rounded-full px-5 font-semibold">Choose a folder</button>
        </div>
        <input ref={zipRef} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => e.target.files && void load(e.target.files)} aria-label="Skill zip" />
        <input ref={dirRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && void load(e.target.files)} aria-label="Skill folder" />
      </div>

      {files.length > 0 && (
        <section className="mt-8 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold">{files.length} files, {(bytes / 1000).toFixed(1)} KB</h2>
            {!hasSkill && <p className="text-sm font-semibold text-red-600">SKILL.md is missing at the top level.</p>}
          </div>
          <ul className="mt-3 grid gap-1 font-mono text-sm sm:grid-cols-2">
            {files.map((f) => <li key={f.path} className="flex items-center gap-1.5 truncate">{isScript(f.path) && <Code2 className="text-[14px] text-amber-600" />}{f.path}</li>)}
          </ul>
          {readNotes.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-muted-fg">{readNotes.map((n) => <li key={n}>{n}</li>)}</ul>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value as SkillCategory)}>
                {SKILL_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
              </Select>
            </Field>
          </div>
          <div className="mt-4"><Field label="Note for the admin (optional)" hint="What it's for, and why any script is needed. It doesn't change the safety result.">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={LIMITS.notes} rows={3} />
          </Field></div>
          <button type="button" onClick={submit} disabled={busy || blocked || !hasSkill} className="btn-primary mt-6 h-12 rounded-full px-6 font-semibold disabled:opacity-50">
            {busy ? 'Checking… Zuva is reading every file' : 'Check and submit'}
          </button>
        </section>
      )}

      {result && (
        <section className={cn('mt-8 rounded-2xl border-2 p-6', result.status === 'rejected' ? 'border-red-500' : result.status === 'pending_admin' ? 'border-teal-600' : 'border-amber-400')} role="status">
          <div className="flex flex-wrap items-center gap-3">
            {result.status === 'rejected' ? <ShieldX className="text-[28px] text-red-600" /> : <ShieldCheck className="text-[28px] text-teal-600" />}
            <h2 className="font-display text-xl font-bold">{result.slug} v{result.version}</h2>
            <StatusChip status={result.status} />
          </div>
          <p className="mt-3">{result.reason}</p>
          {result.findings.length > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {result.findings.map((f, i) => (
                <li key={i} className={cn('rounded-xl p-3', f.severity === 'block' ? 'bg-red-50 dark:bg-red-500/10' : 'bg-amber-50 dark:bg-amber-500/10')}>
                  <strong>{f.severity === 'block' ? 'Blocked' : 'Warning'}: {f.why}</strong>
                  <span className="mt-0.5 block font-mono text-xs text-fg/70">{f.file}, line {f.line}</span>
                </li>
              ))}
            </ul>
          )}
          {result.review && result.review.findings.length > 0 && (
            <div className="mt-4 text-sm"><p className="font-semibold">Zuva noticed:</p><ul className="mt-1 list-disc pl-5">{result.review.findings.map((f, i) => <li key={i}><code>{f.file}</code>: {f.issue}</li>)}</ul></div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink to="/skills/mine" variant="outlined" endIcon={<ArrowRight />}>Your uploads</ButtonLink>
            {result.status === 'rejected' && <button type="button" onClick={() => { setResult(null); setFiles([]); }} className="h-10 rounded-full px-4 font-semibold text-teal-700 hover:underline dark:text-teal-400">Fix it and upload again</button>}
          </div>
        </section>
      )}
    </div>
  );
}
