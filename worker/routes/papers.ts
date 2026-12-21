/**
 * Papers of the day. Public reading (home page panel, /papers, /papers/:id) and admin
 * controls: collect now, review one now, hide or restore a paper.
 */
import { z } from 'zod';
import { body, createRouter, requirePermission, type Ctx } from '../app';
import { audit } from '../lib/db';
import { badRequest, notFound } from '../lib/errors';
import { isLocalRequest } from '../lib/urls';
import { collectCandidates, featuredPaper, getPaper, listPapers, reviewNext, saveCandidates } from '../lib/papers';
import { ARXIV_ID, PAPER_TOPICS } from '@shared/papers';

const papers = createRouter();

/** Public answers are cached at the edge for 10 minutes (never locally, so tests see fresh data). */
async function cached(c: Ctx, key: string, make: () => Promise<unknown>) {
  const cache = isLocalRequest(c.req.url) ? null : caches.default;
  const req = new Request(new URL(`/api/papers/__cache/${key}`, c.req.url).toString());
  const hit = await cache?.match(req);
  if (hit) return new Response(hit.body, hit);
  const res = c.json(await make());
  res.headers.set('cache-control', 'public, max-age=600');
  if (cache) c.executionCtx.waitUntil(cache.put(req, res.clone()));
  return res;
}

papers.get('/featured', (c) => cached(c, 'featured', async () => ({ paper: await featuredPaper(c.env.DB) })));

papers.get('/', (c) => {
  const sort = c.req.query('sort') === 'top' ? 'top' : 'new';
  const topic = c.req.query('topic');
  if (topic && !(PAPER_TOPICS as readonly string[]).includes(topic)) throw badRequest('Unknown topic.');
  const page = Math.min(50, Math.max(0, Number(c.req.query('page')) || 0));
  return cached(c, `list-${sort}-${topic ?? 'all'}-${page}`, () => listPapers(c.env.DB, { sort, topic, page, size: 24 }));
});

papers.get('/:id', (c) => {
  const id = c.req.param('id');
  if (!ARXIV_ID.test(id)) throw notFound('No such paper.');
  return cached(c, `paper-${id}`, async () => {
    const paper = await getPaper(c.env.DB, id);
    if (!paper) throw notFound('No such paper.');
    return { paper };
  });
});

// ── Admin ─────────────────────────────────────────────────────────────────────────
papers.get('/admin/queue', async (c) => {
  requirePermission(c, 'announcement.global');
  const rows = await c.env.DB.prepare(
    `SELECT id, title, day, status, attempts, prescore, stars, upvotes, source FROM papers ORDER BY day DESC, COALESCE(stars, 0) DESC, prescore DESC LIMIT 200`,
  ).all();
  return c.json({ items: rows.results });
});

papers.post('/admin/collect', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const cands = await collectCandidates(c.env);
  const saved = await saveCandidates(c.env.DB, cands);
  await audit(c.env.DB, actor.id, 'papers.collect', undefined, { found: cands.length, saved });
  return c.json({ found: cands.length, saved });
});

papers.post('/admin/review', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const { id } = await body(c, z.object({ id: z.string().regex(ARXIV_ID).optional() }));
  const result = await reviewNext(c.env, id);
  if (!result) throw notFound(id ? 'No such paper.' : 'Nothing is waiting for review.');
  await audit(c.env.DB, actor.id, 'papers.review', result.id, result);
  return c.json(result);
});

papers.patch('/admin/:id', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const id = c.req.param('id');
  if (!ARXIV_ID.test(id)) throw notFound('No such paper.');
  const { hidden } = await body(c, z.object({ hidden: z.boolean() }));
  const res = await c.env.DB.prepare(
    hidden ? `UPDATE papers SET status = 'hidden' WHERE id = ?` : `UPDATE papers SET status = CASE WHEN review IS NULL THEN 'new' ELSE 'reviewed' END WHERE id = ? AND status = 'hidden'`,
  ).bind(id).run();
  if (!res.meta.changes) throw notFound('No such paper.');
  await audit(c.env.DB, actor.id, hidden ? 'papers.hide' : 'papers.unhide', id);
  return c.json({ ok: true });
});

export default papers;
