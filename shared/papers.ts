/**
 * Research papers of the day: shared types, parsing of the paper sources, the review
 * schema Zuva must follow, and the star maths. Pure functions only, so the worker, the
 * web app and the tests all agree.
 */
import { z } from 'zod';

export const PAPER_TOPICS = ['llms', 'inference', 'vision', 'agents', 'learning', 'theory', 'algorithms', 'systems', 'data', 'safety', 'robotics', 'audio', 'other'] as const;
export type PaperTopic = (typeof PAPER_TOPICS)[number];
export const TOPIC_LABEL: Record<PaperTopic, string> = {
  llms: 'Language models', inference: 'Inference & efficiency', vision: 'Computer vision', agents: 'Agents & tools',
  learning: 'Machine learning', theory: 'Theory & maths', algorithms: 'Algorithms', systems: 'Systems & GPUs',
  data: 'Data & evaluation', safety: 'Safety & security', robotics: 'Robotics', audio: 'Speech & audio', other: 'Other',
};

/** arXiv categories we collect: ML, language, vision, AI, algorithms, statistical ML, neural/evolutionary, robotics, IR, distributed systems, security. */
export const ARXIV_CATEGORIES = ['cs.LG', 'cs.CL', 'cs.CV', 'cs.AI', 'cs.DS', 'stat.ML', 'cs.NE', 'cs.RO', 'cs.IR', 'cs.DC', 'cs.CR'];

export const ARXIV_ID = /^\d{4}\.\d{4,5}$/;

export interface PaperCandidate {
  id: string;
  title: string;
  authors: string[];
  abstract: string;
  categories: string[];
  publishedAt: string;
  upvotes: number;
  source: 'hf' | 'arxiv';
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Decodes XML/HTML entities in ONE pass, so "&amp;lt;" becomes "&lt;" (not "<"). */
export const unxml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);

/** arXiv ids arrive as http://arxiv.org/abs/2608.17981v3 → 2608.17981. Old-style ids (hep-th/…) are skipped. */
export function arxivId(raw: string): string | null {
  const m = /(\d{4}\.\d{4,5})(v\d+)?\s*$/.exec(raw.trim());
  return m ? m[1]! : null;
}

/** Parses the arXiv API's Atom feed. Tolerant: a malformed entry is skipped, never fatal. */
export function parseArxivAtom(xml: string): PaperCandidate[] {
  const out: PaperCandidate[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1]!;
    const tag = (t: string) => { const r = new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(e); return r ? clean(unxml(r[1]!)) : ''; };
    const id = arxivId(tag('id'));
    const title = tag('title');
    if (!id || !title) continue;
    const authors = [...e.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map((a) => clean(unxml(a[1]!))).slice(0, 30);
    const categories = [...new Set([...e.matchAll(/<category[^>]*term="([^"]+)"/g)].map((c) => c[1]!))];
    out.push({ id, title, authors, abstract: tag('summary'), categories, publishedAt: tag('published') || new Date().toISOString(), upvotes: 0, source: 'arxiv' });
  }
  return out;
}

/** Parses Hugging Face's daily papers API (a JSON array of { paper: {...} }). */
export function parseHfDaily(data: unknown): PaperCandidate[] {
  if (!Array.isArray(data)) return [];
  const out: PaperCandidate[] = [];
  for (const item of data) {
    const p = (item && typeof item === 'object' && 'paper' in item ? (item as { paper: unknown }).paper : item) as Record<string, unknown> | null;
    if (!p || typeof p !== 'object') continue;
    const id = typeof p.id === 'string' && ARXIV_ID.test(p.id) ? p.id : null;
    const title = clean(String(p.title ?? (item as Record<string, unknown>).title ?? ''));
    if (!id || !title) continue;
    const authors = Array.isArray(p.authors) ? p.authors.map((a) => clean(String((a as { name?: unknown })?.name ?? ''))).filter(Boolean).slice(0, 30) : [];
    out.push({
      id, title, authors,
      abstract: clean(String(p.summary ?? '')),
      categories: [],
      publishedAt: typeof p.publishedAt === 'string' ? p.publishedAt : new Date().toISOString(),
      upvotes: Math.max(0, Math.floor(Number(p.upvotes) || 0)),
      source: 'hf',
    });
  }
  return out;
}

/** Same paper from both sources: keep Hugging Face's upvotes and arXiv's categories. */
export function mergeCandidates(lists: PaperCandidate[][]): PaperCandidate[] {
  const by = new Map<string, PaperCandidate>();
  for (const list of lists) for (const c of list) {
    const prev = by.get(c.id);
    if (!prev) { by.set(c.id, { ...c }); continue; }
    prev.upvotes = Math.max(prev.upvotes, c.upvotes);
    prev.categories = [...new Set([...prev.categories, ...c.categories])];
    if (c.source === 'hf') prev.source = 'hf';
    if (!prev.abstract && c.abstract) prev.abstract = c.abstract;
  }
  return [...by.values()];
}

/** Words that mark a paper as useful to AI and software engineers learning on Skuru. */
const SIGNALS: [RegExp, number][] = [
  [/\b(llm|language model|transformer|attention|token)/i, 2], [/\b(inference|kv[- ]cache|quantiz|distill|sparsit|speculative|batching|latency|throughput)/i, 3],
  [/\b(agent|tool[- ]use|planning|multi-agent|mcp)/i, 2], [/\b(vision|image|video|segmentation|detection|diffusion|multimodal)/i, 2],
  [/\b(gpu|cuda|kernel|compiler|distributed|scal(e|ing))/i, 2], [/\b(retrieval|rag|embedding|vector)/i, 2],
  [/\b(benchmark|evaluation|reasoning|math)/i, 1], [/\b(algorithm|complexity|optimi[sz]ation|graph)/i, 1],
  [/\b(open[- ]source|code|github|release)/i, 1], [/\b(safety|security|jailbreak|robust)/i, 1],
];

/** Pre-score that decides which candidates Zuva reviews first (reviews cost money; candidates don't). */
export function prescore(c: Pick<PaperCandidate, 'title' | 'abstract' | 'upvotes' | 'categories' | 'source'>): number {
  const text = `${c.title} ${c.abstract}`;
  let s = 0;
  for (const [re, w] of SIGNALS) if (re.test(text)) s += w;
  s += Math.log2(1 + c.upvotes) * 2.5;
  if (c.source === 'hf') s += 3;
  if (c.categories.some((x) => ARXIV_CATEGORIES.includes(x))) s += 1;
  if (c.abstract.length < 200) s -= 4;
  return Math.round(s * 100) / 100;
}

// ── The review Zuva writes ─────────────────────────────────────────────────────────
const str = (max: number) => z.string().transform((s) => clean(s).slice(0, max));
const para = (max: number) => z.string().transform((s) => s.trim().replace(/\n{3,}/g, '\n\n').slice(0, max));
const score = z.object({ score: z.coerce.number().transform((n) => Math.min(5, Math.max(1, Math.round(n)))), why: str(240) });

export const RUBRIC = [
  { key: 'novelty', label: 'Novelty', weight: 0.2, help: 'How new is the idea?' },
  { key: 'evidence', label: 'Evidence', weight: 0.25, help: 'Do the experiments back the claims?' },
  { key: 'impact', label: 'Impact', weight: 0.25, help: 'Will engineers use this in real systems?' },
  { key: 'clarity', label: 'Clarity', weight: 0.1, help: 'Is it clearly written and explained?' },
  { key: 'teachability', label: 'Teachability', weight: 0.2, help: 'Can a Skuru learner understand and apply it?' },
] as const;
export type RubricKey = (typeof RUBRIC)[number]['key'];

const quizItem = z.object({
  q: str(240),
  options: z.array(str(160)).length(4),
  answer: z.coerce.number().int().min(0).max(3),
  why: str(300),
});

export const paperReviewSchema = z.object({
  oneLiner: str(220),
  summary: z.array(para(900)).min(1).transform((a) => a.slice(0, 3)),
  analogy: para(600),
  keyIdeas: z.array(str(260)).min(2).transform((a) => a.slice(0, 5)),
  howItWorks: z.array(z.object({ step: str(90), detail: para(420) })).min(2).transform((a) => a.slice(0, 6)),
  whyItMatters: para(700),
  tryIt: z.object({ task: para(500), code: z.string().max(4000).optional().transform((s) => (s ? s.replace(/\r/g, '').slice(0, 1800) : undefined)) }),
  glossary: z.array(z.object({ term: str(60), definition: str(260) })).transform((a) => a.slice(0, 6)).default([]),
  // One malformed question is dropped rather than failing the whole review.
  quiz: z.array(z.unknown()).transform((a) => a.flatMap((q) => { const r = quizItem.safeParse(q); return r.success ? [r.data] : []; }).slice(0, 3))
    .refine((a) => a.length > 0, 'at least one valid quiz question'),
  prerequisites: z.array(z.string()).default([]),
  caveats: z.array(str(260)).transform((a) => a.slice(0, 4)).default([]),
  topic: z.string().transform((t) => ((PAPER_TOPICS as readonly string[]).includes(t) ? (t as PaperTopic) : 'other')),
  level: z.enum(['beginner', 'intermediate', 'advanced']).catch('intermediate'),
  scores: z.object({ novelty: score, evidence: score, impact: score, clarity: score, teachability: score }),
  verdict: str(360),
});
export type PaperReview = z.infer<typeof paperReviewSchema>;

/** Weighted rubric → stars, rounded to the nearest half star (1–5). */
export function starsFrom(scores: Record<RubricKey, { score: number }>): number {
  const raw = RUBRIC.reduce((s, r) => s + r.weight * scores[r.key].score, 0);
  return Math.min(5, Math.max(1, Math.round(raw * 2) / 2));
}

/** Prerequisites must be real Skuru tracks; anything else Zuva names is dropped. */
export function keepKnownTracks(ids: string[], known: Set<string>): string[] {
  return [...new Set(ids.map((s) => s.trim().toLowerCase()))].filter((id) => known.has(id)).slice(0, 4);
}

// ── What the API returns ──────────────────────────────────────────────────────────
export interface PaperCard {
  id: string;
  title: string;
  authors: string[];
  categories: string[];
  publishedAt: string;
  day: string;
  upvotes: number;
  stars: number;
  topic: PaperTopic;
  level: PaperReview['level'];
  oneLiner: string;
  depth: 'full_text' | 'abstract';
}
export interface PaperDetail extends PaperCard {
  abstract: string;
  review: PaperReview;
  reviewedAt: string;
}

export const absUrl = (id: string) => `https://arxiv.org/abs/${id}`;
export const pdfUrl = (id: string) => `https://arxiv.org/pdf/${id}`;
