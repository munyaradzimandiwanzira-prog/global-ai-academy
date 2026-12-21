import { describe, expect, it } from 'vitest';
import {
  arxivId, keepKnownTracks, mergeCandidates, paperReviewSchema, parseArxivAtom, parseHfDaily, prescore, starsFrom, unxml,
} from '../shared/papers';
import { htmlToText } from '../worker/lib/papers';

const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><id>http://arxiv.org/abs/2612.05555v2</id><published>2026-12-20T10:00:00Z</published>
<title>Faster
  KV-Cache Eviction &amp; Reuse</title><summary>  We propose a KV cache policy.  </summary>
<author><name>B. Chari</name></author><author><name>T. Ncube</name></author>
<category term="cs.LG" scheme="x"/><category term="cs.CL"/></entry>
<entry><id>http://arxiv.org/abs/hep-th/9901001v1</id><title>Old style id</title></entry>
<entry><id>http://arxiv.org/abs/2612.00001v1</id><title></title></entry>
</feed>`;

const good = () => ({
  oneLiner: '  A one   liner. ', summary: ['Para one.', 'Para two.', 'p3', 'p4'], analogy: 'Like notes.',
  keyIdeas: ['a', 'b', 'c', 'd', 'e', 'f'], howItWorks: [{ step: 's1', detail: 'd1' }, { step: 's2', detail: 'd2' }],
  whyItMatters: 'Because.', tryIt: { task: 'Try.', code: 'print(1)' }, glossary: [{ term: 't', definition: 'd' }],
  quiz: [{ q: 'Q?', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' }, { q: 'Bad', options: ['a'], answer: 0, why: 'w' }],
  prerequisites: ['transformers'], caveats: ['Preprint.'], topic: 'inference', level: 'advanced',
  scores: { novelty: { score: 4, why: 'n' }, evidence: { score: '9', why: 'e' }, impact: { score: 4, why: 'i' }, clarity: { score: 0, why: 'c' }, teachability: { score: 5, why: 't' } },
  verdict: 'Worth it.',
});

describe('paper sources', () => {
  it('reads arXiv ids and strips versions', () => {
    expect(arxivId('http://arxiv.org/abs/2608.17981v3')).toBe('2608.17981');
    expect(arxivId('2401.0001')).toBe('2401.0001');
    expect(arxivId('hep-th/9901001v1')).toBeNull();
  });
  it('decodes XML entities', () => expect(unxml('a &amp; b &lt;c&gt; &#233; &#x41;')).toBe('a & b <c> é A'));
  it('parses the arXiv Atom feed and skips bad entries', () => {
    const list = parseArxivAtom(ATOM);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: '2612.05555', title: 'Faster KV-Cache Eviction & Reuse', abstract: 'We propose a KV cache policy.', authors: ['B. Chari', 'T. Ncube'], categories: ['cs.LG', 'cs.CL'], source: 'arxiv' });
  });
  it('parses Hugging Face daily papers defensively', () => {
    const list = parseHfDaily([{ paper: { id: '2608.17981', title: ' Recirculation ', summary: 'S', authors: [{ name: 'M' }], upvotes: '12' } }, { paper: { id: 'nope', title: 'x' } }, null, 5]);
    expect(list).toEqual([expect.objectContaining({ id: '2608.17981', title: 'Recirculation', upvotes: 12, source: 'hf', authors: ['M'] })]);
    expect(parseHfDaily({ not: 'an array' })).toEqual([]);
  });
  it('merges the same paper from both sources', () => {
    const [m] = mergeCandidates([parseHfDaily([{ paper: { id: '2612.05555', title: 'T', summary: '', upvotes: 30 } }]), parseArxivAtom(ATOM)]);
    expect(m).toMatchObject({ id: '2612.05555', upvotes: 30, source: 'hf', categories: ['cs.LG', 'cs.CL'], abstract: 'We propose a KV cache policy.' });
  });
  it('pre-scores relevant, upvoted papers higher', () => {
    const base = { title: 'On sheaves', abstract: 'x'.repeat(300), upvotes: 0, categories: ['math.AG'], source: 'arxiv' as const };
    const kv = { ...base, title: 'KV cache quantization for faster LLM inference on GPUs', categories: ['cs.LG'] };
    expect(prescore(kv)).toBeGreaterThan(prescore(base));
    expect(prescore({ ...kv, upvotes: 100, source: 'hf' })).toBeGreaterThan(prescore(kv));
    expect(prescore({ ...kv, abstract: 'short' })).toBeLessThan(prescore(kv));
  });
});

describe('Zuva review', () => {
  it('validates, trims and clamps a review', () => {
    const r = paperReviewSchema.parse(good());
    expect(r.oneLiner).toBe('A one liner.');
    expect(r.summary).toHaveLength(3);
    expect(r.keyIdeas).toHaveLength(5);
    expect(r.quiz).toHaveLength(1); // the malformed question is dropped
    expect(r.scores.evidence.score).toBe(5);
    expect(r.scores.clarity.score).toBe(1);
    expect(paperReviewSchema.parse({ ...good(), topic: 'made-up' }).topic).toBe('other');
    expect(paperReviewSchema.parse({ ...good(), level: 'expert' }).level).toBe('intermediate');
  });
  it('rejects a review without any valid quiz question or key fields', () => {
    expect(paperReviewSchema.safeParse({ ...good(), quiz: [{ q: 'x', options: ['a'], answer: 0, why: '' }] }).success).toBe(false);
    const { scores: _s, ...noScores } = good();
    expect(paperReviewSchema.safeParse(noScores).success).toBe(false);
  });
  it('turns the rubric into half stars', () => {
    const s = (n: number) => ({ score: n });
    expect(starsFrom({ novelty: s(3), evidence: s(3), impact: s(3), clarity: s(3), teachability: s(3) })).toBe(3);
    expect(starsFrom({ novelty: s(5), evidence: s(5), impact: s(5), clarity: s(5), teachability: s(5) })).toBe(5);
    expect(starsFrom({ novelty: s(4), evidence: s(4), impact: s(4), clarity: s(4), teachability: s(5) })).toBe(4); // 4.2
    expect(starsFrom({ novelty: s(5), evidence: s(4), impact: s(5), clarity: s(3), teachability: s(4) })).toBe(4.5); // 4.4
  });
  it('keeps only real Skuru tracks as prerequisites', () => {
    const known = new Set(['python', 'transformers', 'cuda']);
    expect(keepKnownTracks(['Transformers', 'https://evil.example', 'cuda', 'cuda', 'nope'], known)).toEqual(['transformers', 'cuda']);
  });
});

describe('full text', () => {
  it('extracts readable text from arXiv HTML', () => {
    const t = htmlToText('<nav>menu</nav><article><h1>T</h1><p>A &amp; B</p><script>x()</script><math alttext="x^2">..</math><p>End</p></article>');
    expect(t).toContain('A & B');
    expect(t).toContain('x^2');
    expect(t).not.toContain('menu');
    expect(t).not.toContain('x()');
  });
  it('decodes entities once (no double unescaping)', () => {
    expect(htmlToText('<article><p>&amp;lt;b&amp;gt; &lt;i&gt; caf&#233;&nbsp;ok</p></article>')).toBe('&lt;b&gt; <i> café ok');
    expect(unxml('&amp;amp;')).toBe('&amp;');
  });
});
