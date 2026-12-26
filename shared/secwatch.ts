/**
 * Security Watch: shared types, the sources, feed parsing, de-duplication and scoring, the
 * briefing schema Zuva must follow, and the deterministic checks that run before anything is
 * published. Pure functions, shared by the worker, the web app and the tests.
 */
import { z } from 'zod';

// ── Switches ──────────────────────────────────────────────────────────────────────
export interface SecWatchFlags {
  /** Master stop: false stops every stage at once. */
  enabled: boolean;
  collect: boolean;
  brief: boolean;
  course: boolean;
  video: boolean;
  postFacebook: boolean;
  postInstagram: boolean;
  postLinkedin: boolean;
  /** auto: publish when every check passes. approve: hold for an admin's click. */
  mode: 'auto' | 'approve';
}
/** Off by default: an admin turns it on. Approval mode until they choose auto. */
export const DEFAULT_FLAGS: SecWatchFlags = {
  enabled: false, collect: true, brief: true, course: true, video: true,
  postFacebook: false, postInstagram: false, postLinkedin: false, mode: 'approve',
};
export const flagsSchema = z.object({
  enabled: z.boolean(), collect: z.boolean(), brief: z.boolean(), course: z.boolean(), video: z.boolean(),
  postFacebook: z.boolean(), postInstagram: z.boolean(), postLinkedin: z.boolean(), mode: z.enum(['auto', 'approve']),
}).partial();
/** Each setting is checked on its own, so one bad value falls back to its default without resetting the rest. */
export const mergeFlags = (raw: unknown): SecWatchFlags => {
  const out = { ...DEFAULT_FLAGS } as Record<string, unknown>;
  if (raw && typeof raw === 'object') {
    for (const [k, schema] of Object.entries(flagsSchema.shape)) {
      const r = (schema as z.ZodTypeAny).safeParse((raw as Record<string, unknown>)[k]);
      if (r.success && r.data !== undefined) out[k] = r.data;
    }
  }
  return out as unknown as SecWatchFlags;
};
/** A stage runs only if the master switch and its own switch are both on. */
export const stageOn = (f: SecWatchFlags, stage: keyof Omit<SecWatchFlags, 'enabled' | 'mode'>) => f.enabled && f[stage];

// ── Sources ───────────────────────────────────────────────────────────────────────
export type SourceKind = 'news' | 'advisory' | 'kev' | 'package';
export interface Source { id: string; name: string; url: string; kind: SourceKind; format: 'rss' | 'kev' | 'ghsa'; weight: number }
export const SOURCES: Source[] = [
  { id: 'cisa-kev', name: 'CISA Known Exploited Vulnerabilities', url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', kind: 'kev', format: 'kev', weight: 4 },
  { id: 'cisa', name: 'CISA advisories', url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml', kind: 'advisory', format: 'rss', weight: 3 },
  { id: 'ghsa-malware', name: 'GitHub Advisory Database (malware)', url: 'https://api.github.com/advisories?type=malware&per_page=30', kind: 'package', format: 'ghsa', weight: 2 },
  { id: 'thehackernews', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', kind: 'news', format: 'rss', weight: 3 },
  { id: 'bleepingcomputer', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', kind: 'news', format: 'rss', weight: 3 },
  { id: 'securityweek', name: 'SecurityWeek', url: 'https://www.securityweek.com/feed/', kind: 'news', format: 'rss', weight: 2 },
  { id: 'krebs', name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', kind: 'news', format: 'rss', weight: 2 },
  { id: 'darkreading', name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', kind: 'news', format: 'rss', weight: 2 },
  { id: 'therecord', name: 'The Record', url: 'https://therecord.media/feed', kind: 'news', format: 'rss', weight: 2 },
];
export const sourceName = (id: string) => SOURCES.find((s) => s.id === id)?.name ?? id;

export interface SecItem {
  source: string;
  url: string;
  title: string;
  summary: string;
  publishedAt: string;
  kind: SourceKind;
  severity?: string;
}

const clean = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–' };
/** Decodes entities in ONE pass ("&amp;lt;" becomes "&lt;", not "<"). */
export const unent = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);
const text = (s: string, max: number) => unent(clean(s)).replace(/\s+/g, ' ').replace(/\s*\[\.\.\.\]$/, '').trim().slice(0, max);
const safeUrl = (u: string) => { try { const x = new URL(unent(u.trim())); return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : null; } catch { return null; } };
const isoDate = (s: string) => { const d = new Date(s.trim()); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };

/** RSS 2.0 and Atom. Tolerant: a malformed entry is skipped, never fatal. */
export function parseFeed(xml: string, source: Source, max = 40): SecItem[] {
  const out: SecItem[] = [];
  const blocks = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].slice(0, max);
  for (const [b] of blocks) {
    const tag = (t: string) => { const r = new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i').exec(b); return r ? r[1]! : ''; };
    const link = tag('link').trim() || /<link[^>]*href="([^"]+)"/i.exec(b)?.[1] || tag('guid');
    const url = safeUrl(clean(link));
    const title = text(tag('title'), 220);
    if (!url || !title) continue;
    const when = isoDate(clean(tag('pubDate') || tag('published') || tag('updated') || tag('dc:date'))) ?? new Date().toISOString();
    out.push({ source: source.id, url, title, summary: text(tag('description') || tag('summary') || tag('content'), 600), publishedAt: when, kind: source.kind });
  }
  return out;
}

/** CISA KEV: the newest entries (dateAdded) become advisory items. */
export function parseKev(data: unknown, max = 15): SecItem[] {
  const list = (data as { vulnerabilities?: Record<string, string>[] })?.vulnerabilities;
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded))).slice(0, max).flatMap((v) => {
    const cve = /^CVE-\d{4}-\d{4,}$/.test(v.cveID ?? '') ? v.cveID! : null;
    if (!cve) return [];
    return [{
      source: 'cisa-kev', url: `https://nvd.nist.gov/vuln/detail/${cve}`, kind: 'kev' as const, severity: 'exploited',
      title: text(`${cve}: ${v.vulnerabilityName ?? `${v.vendorProject} ${v.product}`}`, 220),
      summary: text(`${v.shortDescription ?? ''} Known to be exploited in the wild; added to CISA's catalogue on ${v.dateAdded}.${v.knownRansomwareCampaignUse === 'Known' ? ' Used in ransomware campaigns.' : ''}`, 600),
      publishedAt: isoDate(String(v.dateAdded)) ?? new Date().toISOString(),
    }];
  });
}

/** GitHub advisories (malware): malicious packages in npm, PyPI and others. */
export function parseGhsa(data: unknown, max = 20): SecItem[] {
  if (!Array.isArray(data)) return [];
  return data.slice(0, max).flatMap((a: Record<string, unknown>) => {
    const url = typeof a.html_url === 'string' ? safeUrl(a.html_url) : null;
    if (!url || typeof a.summary !== 'string') return [];
    const pkgs = Array.isArray(a.vulnerabilities) ? [...new Set(a.vulnerabilities.map((v: { package?: { ecosystem?: string; name?: string } }) => `${v.package?.name} (${v.package?.ecosystem})`))].slice(0, 4).join(', ') : '';
    return [{ source: 'ghsa-malware', url, kind: 'package' as const, severity: String(a.severity ?? 'unknown'), title: text(a.summary, 220),
      summary: text(`${a.summary}. Packages: ${pkgs}.`, 600), publishedAt: isoDate(String(a.published_at)) ?? new Date().toISOString() }];
  });
}

// ── De-duplication and scoring ───────────────────────────────────────────────────
const STOP = new Set('a an the and or of to in on for with by from at as is are was were be been new over after into via its it this that how why what'.split(' '));
export const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w)));
export function similarity(a: string, b: string): number {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

const SIGNALS: [RegExp, number][] = [
  [/\b(actively exploited|exploited in the wild|zero[- ]day|0-day)\b/i, 4], [/\b(ransomware|data breach|supply[- ]chain)\b/i, 3],
  [/\b(ai agent|agent skill|llm|prompt injection|mcp|copilot|chatgpt|claude|cursor|codex|model)\b/i, 3],
  [/\b(npm|pypi|github|package|dependency|ci\/cd|developer|open[- ]source)\b/i, 2], [/\b(phishing|credential|password|infostealer|mfa|passkey)\b/i, 2],
  [/\b(critical|patch now|emergency|urgent)\b/i, 2], [/\b(windows|chrome|apple|android|microsoft|cloud|aws|azure)\b/i, 1],
];
export interface ScoredItem extends SecItem { score: number; alsoReportedBy: string[] }

/** Merges near-duplicates (same story from several outlets), then scores: weight, signals, coverage, freshness. */
export function rank(items: SecItem[], now = Date.now()): ScoredItem[] {
  const groups: ScoredItem[] = [];
  for (const it of items) {
    const g = groups.find((x) => x.url === it.url || similarity(x.title, it.title) >= 0.6);
    if (g) { if (it.source !== g.source && !g.alsoReportedBy.includes(it.source)) g.alsoReportedBy.push(it.source); continue; }
    groups.push({ ...it, score: 0, alsoReportedBy: [] });
  }
  const w = (id: string) => SOURCES.find((s) => s.id === id)?.weight ?? 1;
  for (const g of groups) {
    const t = `${g.title} ${g.summary}`;
    let s = w(g.source) + g.alsoReportedBy.reduce((n, id) => n + w(id), 0) * 1.5;
    for (const [re, v] of SIGNALS) if (re.test(t)) s += v;
    const ageH = (now - new Date(g.publishedAt).getTime()) / 36e5;
    s -= Math.max(0, ageH - 24) / 12;
    g.score = Math.round(s * 100) / 100;
  }
  return groups.sort((a, b) => b.score - a.score);
}

// ── The briefing Zuva writes ─────────────────────────────────────────────────────
const s = (max: number) => z.string().transform((v) => v.replace(/\s+/g, ' ').trim().slice(0, max));
const steps = (n: number) => z.array(s(240)).transform((a) => a.filter(Boolean).slice(0, n));
const quizItem = z.object({ q: s(240), options: z.array(s(160)).length(4), answer: z.coerce.number().int().min(0).max(3), why: s(300) });
export const AUDIENCES = ['developer', 'executive', 'platform'] as const;
export type Audience = (typeof AUDIENCES)[number];
export const AUDIENCE_LABEL: Record<Audience, string> = { developer: 'Developers', executive: 'Executives', platform: 'Platforms and IT' };

export const briefSchema = z.object({
  headline: s(110),
  summary: s(600),
  trend: s(500),
  stories: z.array(z.object({
    itemId: z.coerce.number().int(),
    title: s(160),
    what: s(700),
    whoIsAffected: s(300),
    severity: z.enum(['critical', 'high', 'medium', 'low']).catch('medium'),
    developerSteps: steps(5), executiveSteps: steps(4), platformSteps: steps(5), checkYourself: steps(4),
  })).min(1).transform((a) => a.slice(0, 6)),
  lesson: z.object({
    audience: z.enum(AUDIENCES).catch('developer'),
    title: s(120),
    body: z.string().transform((v) => v.trim().slice(0, 4000)),
    checklist: steps(8),
    quiz: z.array(z.unknown()).transform((a) => a.flatMap((q) => { const r = quizItem.safeParse(q); return r.success ? [r.data] : []; }).slice(0, 3)),
  }),
  video: z.object({ hook: s(140), beats: z.array(s(150)).min(3).transform((a) => a.slice(0, 9)), cta: s(160) }),
  posts: z.object({ facebook: s(1500), instagram: s(1500), linkedin: s(2800) }),
});
export type Brief = z.infer<typeof briefSchema>;

/** Numbers worth checking: 3+ digits, decimals, percentages, money and "x million". Years are fine. */
export function factNumbers(textIn: string): string[] {
  const out = new Set<string>();
  for (const m of textIn.matchAll(/\$?\d[\d,]*(?:\.\d+)?\s*(?:%|percent|million|billion|thousand|k\b)?/gi)) {
    const raw = m[0].trim();
    const digits = raw.replace(/[^\d.]/g, '');
    if (/^(19|20)\d\d$/.test(digits)) continue; // a year
    if (digits.replace('.', '').length < 3 && !/%|percent|million|billion/i.test(raw)) continue; // small counts ("3 steps")
    out.add(digits.replace(/^0+(?=\d)/, ''));
  }
  return [...out];
}
const BANNED: [RegExp, string][] = [
  [/(curl|wget)[^\n]*\|\s*(ba)?sh/i, 'pipe-to-shell command'],
  [/powershell[^\n]*(-enc|iex|invoke-expression|downloadstring)/i, 'PowerShell download/execute'],
  [/\b(eval|exec)\s*\(\s*(atob|base64|decode)/i, 'obfuscated execution'],
  [/\bmorgan freeman\b/i, 'a real person\'s name in the narration'],
];

export interface CheckResult { ok: boolean; problems: string[] }
/**
 * Runs before anything is published: every story points at a collected item, every important
 * number appears in the sources, and nothing dangerous or off-limits is in the text.
 */
export function checkBrief(brief: Brief, sources: { id: number; title: string; summary: string }[]): CheckResult {
  const problems: string[] = [];
  const ids = new Set(sources.map((x) => x.id));
  const byId = new Map(sources.map((x) => [x.id, x]));
  for (const st of brief.stories) {
    const src = byId.get(st.itemId);
    if (!ids.has(st.itemId) || !src) { problems.push(`story "${st.title}" does not match a collected item`); continue; }
    // The story must be about the report it cites: share at least two meaningful words with it.
    const shared = [...words(`${st.title} ${st.what}`)].filter((w) => words(`${src.title} ${src.summary}`).has(w)).length;
    if (shared < 2) problems.push(`story "${st.title}" does not match its cited source`);
  }
  const sourceText = sources.map((x) => `${x.title} ${x.summary}`).join(' ');
  const known = new Set(factNumbers(sourceText));
  const all = [brief.headline, brief.summary, brief.trend, ...brief.stories.flatMap((x) => [x.title, x.what, x.whoIsAffected]), brief.video.hook, ...brief.video.beats, brief.posts.facebook, brief.posts.instagram, brief.posts.linkedin].join(' \n ');
  for (const n of factNumbers(all)) if (!known.has(n)) problems.push(`the number ${n} is not in any source`);
  const everything = JSON.stringify(brief);
  for (const [re, what] of BANNED) if (re.test(everything)) problems.push(`contains ${what}`);
  if (brief.lesson.quiz.length < 1) problems.push('the lesson has no valid quiz question');
  return { ok: problems.length === 0, problems };
}

/** Links in posts come from us, never from the model. */
export function postText(body: string, link: string) {
  const noLinks = body.replace(/https?:\/\/\S+/g, '').replace(/\s+\n/g, '\n').trim();
  return `${noLinks}\n\n${link}\n\nMade with AI from public security reports. Sources on the page.`;
}

// ── API shapes ───────────────────────────────────────────────────────────────────
export interface BriefSource { id: number; source: string; sourceName: string; url: string; title: string; publishedAt: string; kind: SourceKind }
export interface PublicBrief { day: string; status: string; brief: Brief; sources: BriefSource[]; publishedAt: string | null }
export interface LessonCard { id: number; day: string; slug: string; title: string; audience: Audience; body: string; checklist: string[]; quiz: Brief['lesson']['quiz'] }
