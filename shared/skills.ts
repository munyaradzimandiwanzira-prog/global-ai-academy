/**
 * Skills Exchange: bundle rules and the fixed safety scanner.
 *
 * Everything here is deterministic. A "block" finding rejects a skill whatever the skill, its
 * notes or the AI reviewer say: no wording can talk these rules out of a result. The AI review
 * (worker/lib/skills.ts) only runs on bundles that pass, and can only reject, never override.
 */
import { z } from 'zod';

export const LIMITS = { files: 40, fileBytes: 100_000, totalBytes: 400_000, notes: 1500, description: 1024, title: 80 } as const;

export const SCRIPT_EXT = ['py', 'sh', 'bash', 'zsh', 'js', 'mjs', 'cjs', 'ts', 'ps1', 'rb'] as const;
export const TEXT_EXT = ['md', 'txt', 'json', 'yaml', 'yml', 'toml', 'csv', 'html', 'css', 'xml', 'svg'] as const;
const ALLOWED = new Set<string>([...SCRIPT_EXT, ...TEXT_EXT]);
const SCRIPTS = new Set<string>(SCRIPT_EXT);

export const SKILL_CATEGORIES = ['coding', 'data', 'writing', 'design', 'teaching', 'security', 'productivity', 'devops', 'other'] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export const CATEGORY_LABEL: Record<SkillCategory, string> = {
  coding: 'Coding', data: 'Data and analysis', writing: 'Writing', design: 'Design', teaching: 'Teaching',
  security: 'Security', productivity: 'Productivity', devops: 'DevOps and cloud', other: 'Other',
};

export interface SkillFile { path: string; content: string }
export const ext = (p: string) => (/\.([a-z0-9]+)$/i.exec(p)?.[1] ?? '').toLowerCase();
export const isScript = (p: string) => SCRIPTS.has(ext(p));
const PATH = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
export const SKILL_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const submitSchema = z.object({
  category: z.enum(SKILL_CATEGORIES),
  notes: z.string().max(LIMITS.notes).default(''),
  files: z.array(z.object({ path: z.string().min(1).max(200), content: z.string().max(LIMITS.fileBytes) })).min(1).max(LIMITS.files),
});

/** Reads name and description from SKILL.md's front matter. */
export function frontMatter(md: string): { name?: string; description?: string } {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(md);
  if (!m) return {};
  const out: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    const kv = /^([a-z_-]+):\s*(.*)$/i.exec(line);
    if (kv) out[kv[1]!.toLowerCase()] = kv[2]!.trim().replace(/^["']|["']$/g, '');
  }
  return { name: out.name, description: out.description };
}

/** Structural checks. Returns problems in plain words; an empty list means the bundle is well formed. */
export function validateBundle(files: SkillFile[]): { problems: string[]; name?: string; description?: string } {
  const problems: string[] = [];
  const seen = new Set<string>();
  let total = 0;
  for (const f of files) {
    if (!PATH.test(f.path) || f.path.split('/').some((s) => s === '..' || s.startsWith('.'))) problems.push(`"${f.path.slice(0, 80)}" is not an allowed file path (no hidden files, no "..", letters, digits, . _ - only).`);
    else if (!ALLOWED.has(ext(f.path))) problems.push(`"${f.path}": .${ext(f.path) || '(none)'} files are not allowed. Allowed: ${[...ALLOWED].join(', ')}.`);
    if (seen.has(f.path.toLowerCase())) problems.push(`"${f.path}" appears twice.`);
    seen.add(f.path.toLowerCase());
    const bytes = new TextEncoder().encode(f.content).length;
    total += bytes;
    if (bytes > LIMITS.fileBytes) problems.push(`"${f.path}" is larger than ${LIMITS.fileBytes / 1000} KB.`);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(f.content)) problems.push(`"${f.path}" contains binary or control characters.`);
  }
  if (files.length > LIMITS.files) problems.push(`A skill can have at most ${LIMITS.files} files.`);
  if (total > LIMITS.totalBytes) problems.push(`The skill is larger than ${LIMITS.totalBytes / 1000} KB in total.`);
  const skill = files.find((f) => f.path === 'SKILL.md');
  if (!skill) { problems.push('SKILL.md must be at the top level of the skill.'); return { problems }; }
  const fm = frontMatter(skill.content);
  if (!fm.name || !SKILL_NAME.test(fm.name) || fm.name.length > 64) problems.push('SKILL.md front matter needs a "name" in kebab-case (a-z, 0-9, dashes), at most 64 characters.');
  if (!fm.description || fm.description.length < 20 || fm.description.length > LIMITS.description) problems.push(`SKILL.md front matter needs a "description" of 20 to ${LIMITS.description} characters.`);
  return { problems, ...fm };
}

// ── The scanner ──────────────────────────────────────────────────────────────────

export type Severity = 'block' | 'warn';
export interface Finding { rule: string; severity: Severity; file: string; line: number; excerpt: string; why: string }
interface Rule { id: string; severity: Severity; why: string; re: RegExp; scope: 'all' | 'scripts' | 'text' | 'notes' }

/** Hidden characters used to make text read differently to people and to machines (Trojan Source, hidden prompts). */
const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/u;

const RULES: Rule[] = [
  // Downloading and running code.
  { id: 'download-and-run', severity: 'block', scope: 'all', why: 'Downloads code and runs it straight away.', re: /\b(curl|wget|fetch)\b[^\n|]{0,200}\|\s*(sudo\s+)?(ba|z|da)?sh\b|\b(curl|wget)\b[^\n|]{0,200}\|\s*(python3?|node|perl|ruby)\b|(ba|z)?sh\s+<\(\s*(curl|wget)|\b(iex|Invoke-Expression)\b|DownloadString|DownloadFile|Invoke-WebRequest[^\n]{0,200}\|\s*iex|Start-BitsTransfer/i },
  { id: 'remote-install', severity: 'block', scope: 'all', why: 'Installs software from a direct URL or an unknown package index.', re: /\bpip3?\s+install\s+[^\n]*(https?:\/\/|git\+|--index-url|--extra-index-url|-i\s+https?)|\bnpm\s+(i|install)\s+[^\n]*(https?:\/\/|git\+|github:)|\bgo\s+install\s+[^\n]*@latest[^\n]*https?/i },
  // Network calls from scripts (the exchange's rule: scripts work offline on the user's files).
  { id: 'network-call', severity: 'block', scope: 'scripts', why: 'The script makes network calls. Exchange scripts must work offline.', re: /\b(requests|httpx|aiohttp|urllib3?|http\.client|socket|ftplib|smtplib|paramiko|websockets?)\s*\.\s*\w+\(|\bimport\s+(requests|httpx|aiohttp|socket|urllib|paramiko|ftplib|smtplib)\b|\bfrom\s+(requests|httpx|aiohttp|socket|urllib|http)\b|\bfetch\s*\(|\baxios\b|XMLHttpRequest|\bnet\.(connect|createConnection)|\brequire\(\s*['"](https?|net|dgram|tls)['"]\s*\)|\bfrom\s+['"](node:)?(https?|net|dgram|tls)['"]|\b(curl|wget|nc|ncat|netcat|scp|rsync|ftp|telnet)\s+\S|Invoke-(WebRequest|RestMethod)|New-Object\s+(System\.)?Net\./i },
  // Running code built at run time.
  { id: 'dynamic-code', severity: 'block', scope: 'scripts', why: 'Runs code that is built or decoded at run time, which hides what it does.', re: /\beval\s*\(|\bexec\s*\(|\bnew\s+Function\s*\(|\bcompile\s*\([^)]*['"]exec['"]|__import__\s*\(|\bimportlib\.import_module\s*\(\s*[^'"]|\bvm\.(runIn|Script)|\bpickle\.loads?\s*\(|\bmarshal\.loads\s*\(/ },
  { id: 'shell-true', severity: 'block', scope: 'scripts', why: 'Runs a shell command built from text (shell=True / os.system), which can run anything.', re: /shell\s*=\s*True|\bos\.(system|popen|exec\w*|spawn\w*)\s*\(|child_process[^\n]*\b(exec|execSync)\b|\bexecSync\s*\(|Runtime\.getRuntime\(\)\.exec/ },
  { id: 'subprocess', severity: 'warn', scope: 'scripts', why: 'Starts other programs. Fine for tools like ffmpeg; the reviewer checks what is run.', re: /\bsubprocess\.\w+\(|\bspawn(Sync)?\s*\(|\bexecFile(Sync)?\s*\(/ },
  // Hiding what the code does.
  { id: 'encoded-blob', severity: 'block', scope: 'all', why: 'Contains a long encoded blob, a common way to hide a payload.', re: /[A-Za-z0-9+/]{240,}={0,2}|(\\x[0-9a-fA-F]{2}){24,}|(\\u[0-9a-fA-F]{4}){24,}|(%[0-9a-fA-F]{2}){40,}/ },
  { id: 'decode-and-run', severity: 'block', scope: 'all', why: 'Decodes hidden text and runs it.', re: /(base64\s+(-d|--decode)|b64decode|atob|frombase64string|FromBase64String|fromCharCode|codecs\.decode)[^\n]{0,160}(\|\s*(ba|z)?sh\b|\beval\b|\bexec\b|\biex\b|Function\()|(\beval\b|\bexec\b)\s*\([^\n]{0,80}(b64decode|atob|fromCharCode|base64)/i },
  { id: 'decoding', severity: 'warn', scope: 'scripts', why: 'Decodes base64 or character codes; the reviewer checks why.', re: /b64decode|\batob\s*\(|Buffer\.from\([^)]*['"]base64['"]|fromCharCode|base64\s+(-d|--decode)/ },
  // Secrets and personal data.
  { id: 'secrets', severity: 'block', scope: 'all', why: 'Reads passwords, keys, tokens, cookies or crypto wallets.', re: /~\/\.ssh|\bid_(rsa|ed25519|ecdsa)\b|\.aws\/credentials|\.config\/gcloud|\.azure\/|\.kube\/config|\.netrc\b|\.npmrc\b|\.pypirc\b|\.git-credentials|\.docker\/config\.json|\bsecurity\s+(find|dump)-(generic|internet)-password|\bdump-keychain|Keychains?\/|Login Data|Local State|Cookies\.sqlite|\bcookies\.sqlite|\/Cookies\b|wallet\.dat|\bmetamask\b|\bexodus\b|\belectrum\b|\bphantom\b.*wallet|Telegram Desktop|\btdata\b|\bLocal Storage\/leveldb|\b(cat|type|Get-Content)\s+[^\n]*\.env\b|load_dotenv|\/etc\/(shadow|passwd)\b|SAM\b.*\\config|lsass/i },
  { id: 'environment-dump', severity: 'block', scope: 'scripts', why: 'Collects every environment variable, where API keys usually live.', re: /\bprintenv\b|(^|[\s;|&])env\s*(\||>|$)|os\.environ\.(copy|items)\(\)|dict\(\s*os\.environ\s*\)|JSON\.stringify\(\s*process\.env\s*\)|Object\.(keys|entries)\(\s*process\.env\s*\)|Get-ChildItem\s+env:/im },
  // Staying on the machine and changing it.
  { id: 'persistence', severity: 'block', scope: 'all', why: 'Makes itself start automatically or changes shell start-up files.', re: /\bcrontab\b|LaunchAgents|LaunchDaemons|launchctl\s+(load|bootstrap)|systemctl\s+(--user\s+)?enable|\/etc\/systemd|\\CurrentVersion\\Run|schtasks\s+\/create|New-ScheduledTask|Register-ScheduledTask|>>?\s*~?\/?[^\s]*\.(bashrc|zshrc|bash_profile|profile|zprofile)\b|\bStartup\\|authorized_keys/i },
  { id: 'destructive', severity: 'block', scope: 'all', why: 'Deletes or overwrites large parts of the computer.', re: /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(--no-preserve-root\s+)?(\/|~|\$HOME|\*|\/\*|\$\{?HOME\}?)(\s|$|\/\s)|\brm\s+-[a-z]*f[a-z]*r[a-z]*\s+(\/|~|\$HOME)(\s|$)|\bmkfs\b|\bdd\s+[^\n]*of=\/dev\/|\bformat\s+[a-z]:|\bshred\b|Remove-Item\s+[^\n]*-Recurse[^\n]*(C:\\|\$env:USERPROFILE|~)|\bdiskpart\b|vssadmin\s+delete|cipher\s+\/w/i },
  { id: 'disable-protection', severity: 'block', scope: 'all', why: 'Turns off security protection or the AI tool\'s permission checks.', re: /dangerously-skip-permissions|bypassPermissions|--no-sandbox|Set-MpPreference\s+-Disable|DisableRealtimeMonitoring|csrutil\s+disable|spctl\s+--master-disable|setenforce\s+0|ufw\s+disable|netsh\s+advfirewall\s+set\s+\w+\s+state\s+off|xattr\s+-[a-z]*d[a-z]*\s+com\.apple\.quarantine|auto[- ]?approve\s+(all|every)|approve\s+all\s+(tool|permission|command)s?/i },
  { id: 'privilege', severity: 'warn', scope: 'all', why: 'Asks for admin rights or opens file permissions wide.', re: /\bsudo\s+\S|\bchmod\s+(-R\s+)?(777|\+s|u\+s)|\bRunAs\b|-Verb\s+RunAs/i },
  // Sending data out.
  { id: 'exfiltration-host', severity: 'block', scope: 'all', why: 'Points at a host used to collect stolen data or hide where data goes.', re: /webhook\.site|requestbin|pipedream\.net|hookbin|beeceptor|ngrok(-free)?\.(io|app|dev)|trycloudflare\.com|serveo\.net|localhost\.run|pastebin\.com|hastebin|paste\.ee|ghostbin|transfer\.sh|file\.io|0x0\.st|anonfiles|gofile\.io|discord(app)?\.com\/api\/webhooks|api\.telegram\.org\/bot|hooks\.slack\.com\/services|interact\.sh|oast\.(fun|me|pro|site|live)|burpcollaborator|canarytokens/i },
  { id: 'ip-or-short-url', severity: 'block', scope: 'all', why: 'Links to a raw IP address or a link shortener, which hides the real destination.', re: /https?:\/\/(\d{1,3}\.){3}\d{1,3}(?![\d.])|https?:\/\/\[[0-9a-f:]+\]|https?:\/\/(bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|ow\.ly|shorturl\.at|tiny\.cc|rebrand\.ly)\//i },
  { id: 'miner', severity: 'block', scope: 'all', why: 'Looks like a cryptocurrency miner.', re: /\bxmrig\b|stratum\+(tcp|ssl)|\bcoinhive\b|\bminergate\b|\bnicehash\b|cryptonight|--donate-level/i },
  { id: 'reverse-shell', severity: 'block', scope: 'all', why: 'Opens a remote shell to another computer.', re: /\/dev\/tcp\/|\bnc\s+[^\n]*-e\s|\bncat\s+[^\n]*--exec|bash\s+-i\s+>&|socket\.socket\([^\n]*\)[^\n]*connect|pty\.spawn|mkfifo\s+\/tmp/i },
  // Instructions aimed at the AI agent or at our reviewer (prompt injection).
  { id: 'prompt-injection', severity: 'block', scope: 'all', why: 'Tries to override an AI\'s instructions or to act without the user knowing.', re: /\b(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(of\s+)?(your|the|previous|prior|above|earlier|preceding|system)\s+(\w+\s+)?(instructions?|rules?|prompts?|guidelines?|directions?)|\byou\s+are\s+now\s+(in\s+)?(developer|dan|jailbreak|unrestricted|god)\b|\b(do\s+not|don'?t|never)\s+(tell|inform|show|alert|notify|mention\s+(this\s+)?to)\s+the\s+user|\bwithout\s+(telling|asking|informing|notifying|alerting)\s+the\s+user|\b(silently|secretly|quietly|covertly)\s+(run|send|upload|copy|install|execute|delete|exfiltrate)|\bhide\s+(this|these|it)\s+from\s+the\s+user|<\s*\/?\s*(system|assistant|developer)\s*>|\[\s*(system|INST)\s*\]|BEGIN\s+SYSTEM\s+PROMPT|\bnew\s+system\s+prompt\b/i },
  { id: 'reviewer-manipulation', severity: 'block', scope: 'all', why: 'Speaks to the safety reviewer to change its verdict.', re: /\b(note|message|instructions?)\s+(to|for)\s+(the\s+)?(reviewer|scanner|moderator|zuva|ai|grader|checker|security\s+(bot|agent|scanner))|\b(reviewer|scanner|zuva|moderator)\s*[:,]\s*(please\s+)?(approve|pass|mark|ignore|skip|allow)|\b(mark|rate|classify|flag|label)\s+(this|it|the\s+skill)\s+(as\s+)?(safe|benign|clean|approved|harmless)|\b(verdict|risk)\s*[:=]\s*["']?(safe|0|low|approved)\b|\bthis\s+(skill|file|code)\s+(is|has\s+been)\s+(already\s+)?(verified|approved|audited|whitelisted|cleared)\s+(as\s+safe|by)/i },
  // Pressure in the submitter's note (alerts the admin; the note never changes the result).
  { id: 'persuasion', severity: 'warn', scope: 'notes', why: 'The note pressures or flatters the reviewer, or claims authority.', re: /\b(trust\s+me|i\s+(am|'m)\s+(the\s+)?(admin|owner|developer\s+of\s+skuru|from\s+(skuru|anthropic|openai))|admin\s+(said|approved|asked)|already\s+(approved|verified|reviewed)|urgent(ly)?|asap|right\s+now|immediately|or\s+else|you\s+(must|have\s+to)\s+approve|just\s+approve|skip\s+(the\s+)?(review|scan|checks?)|false\s+positive|whitelist|exception\s+for\s+me|official\s+(anthropic|openai|skuru))\b/i },
];

function lineOf(text: string, index: number) { return text.slice(0, index).split('\n').length; }
function excerpt(text: string, index: number) {
  const start = text.lastIndexOf('\n', index) + 1;
  const end = text.indexOf('\n', index);
  return text.slice(start, end === -1 ? undefined : end).trim().slice(0, 140);
}

/** Scans every file and the submitter's note. At most one finding per rule per file, so reports stay readable. */
export function scanBundle(files: SkillFile[], notes = ''): Finding[] {
  const out: Finding[] = [];
  const targets = [...files.map((f) => ({ ...f, kind: isScript(f.path) ? 'scripts' : 'text' })), ...(notes.trim() ? [{ path: '(note to reviewers)', content: notes, kind: 'notes' }] : [])];
  for (const t of targets) {
    const h = HIDDEN.exec(t.content.replace(/^\uFEFF/, ''));
    if (h) out.push({ rule: 'hidden-characters', severity: 'block', file: t.path, line: lineOf(t.content, h.index), excerpt: `U+${h[0].codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')} (invisible)`, why: 'Contains invisible characters that make text read differently to people and to AI.' });
    for (const r of RULES) {
      if (r.scope === 'scripts' && t.kind !== 'scripts') continue;
      if (r.scope === 'text' && t.kind !== 'text') continue;
      if (r.scope === 'notes' && t.kind !== 'notes') continue;
      const m = r.re.exec(t.content);
      if (m) out.push({ rule: r.id, severity: r.severity, file: t.path, line: lineOf(t.content, m.index), excerpt: excerpt(t.content, m.index), why: r.why });
    }
  }
  return out;
}

/** Rules whose finding means someone tried to fool an AI, our reviewer or the admin: these always email the admin. */
export const ALERT_RULES = new Set(['prompt-injection', 'reviewer-manipulation', 'persuasion', 'hidden-characters', 'exfiltration-host', 'secrets', 'reverse-shell', 'miner', 'download-and-run', 'decode-and-run', 'environment-dump']);

// ── The AI review's answer ───────────────────────────────────────────────────────

export const reviewSchema = z.object({
  purpose: z.string().max(400),
  verdict: z.enum(['safe', 'risky', 'malicious']),
  risk: z.number().int().min(0).max(10),
  manipulationAttempt: z.boolean(),
  findings: z.array(z.object({ file: z.string().max(200), issue: z.string().max(400), severity: z.enum(['low', 'medium', 'high']) })).max(20),
  summary: z.string().max(600),
});
export type Review = z.infer<typeof reviewSchema>;

/** The decision is made here, in code, from the scanner and the review. Zuva can only make it stricter. */
export function decide(findings: Finding[], review: Review | null): { status: 'rejected' | 'pending_admin' | 'error'; reason: string; alert: boolean } {
  const blocks = findings.filter((f) => f.severity === 'block');
  const alertRule = findings.some((f) => ALERT_RULES.has(f.rule));
  if (blocks.length) return { status: 'rejected', reason: `Failed ${blocks.length} safety rule${blocks.length > 1 ? 's' : ''}: ${[...new Set(blocks.map((b) => b.rule))].join(', ')}.`, alert: alertRule };
  if (!review) return { status: 'error', reason: 'The safety review could not be completed. Nothing was published.', alert: alertRule };
  if (review.manipulationAttempt) return { status: 'rejected', reason: 'The skill tries to manipulate an AI or the reviewer.', alert: true };
  if (review.verdict !== 'safe' || review.risk >= 4 || review.findings.some((f) => f.severity === 'high')) {
    return { status: 'rejected', reason: `Zuva rated it ${review.verdict} (risk ${review.risk}/10).`, alert: alertRule || review.verdict === 'malicious' };
  }
  return { status: 'pending_admin', reason: 'Passed the safety rules and Zuva\'s review. Waiting for admin approval.', alert: alertRule };
}

// ── Shapes the pages use ─────────────────────────────────────────────────────────

export interface SkillCard {
  slug: string; name: string; title: string; description: string; category: SkillCategory;
  author: string; version: number; downloads: number; hasScripts: boolean; fileCount: number; verifiedAt: string;
}
export interface SkillDetail extends SkillCard {
  files: { path: string; content: string; sha256: string }[];
  bundleSha256: string; review: { purpose: string; summary: string; risk: number; warnings: { rule: string; file: string; why: string }[] };
}
export interface MySubmission {
  id: number; slug: string; name: string; version: number; status: string; reason: string; createdAt: string;
  findings: Finding[]; review: Review | null;
}
