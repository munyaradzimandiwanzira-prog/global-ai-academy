/**
 * Public numbers for the home page: which courses are trending, and how many learners and
 * countries the academy reaches. Aggregates only; nothing about any one person. Cached for
 * 10 minutes so a busy home page costs a few database reads an hour.
 */
import { createRouter } from '../app';
import { isLocalRequest } from '../lib/urls';

const highlights = createRouter();
const TRENDING_DAYS = 14;
/** Below this, a course isn't "trending", and the row is hidden rather than padded. */
const MIN_LEARNERS = 3;

/** Which course a page belongs to, by its address. Mirrors courseOfPath in src/lib/courses.ts. */
export function courseKey(path: string): string | null {
  const learn = /^\/learn\/([a-z0-9-]+)/.exec(path);
  if (learn) return learn[1]!;
  if (path.startsWith('/cambridge/esl')) return 'cambridge-esl';
  if (path.startsWith('/cambridge/maths')) return 'cambridge-maths';
  if (path === '/kids' || path.startsWith('/kids/')) return path.startsWith('/kids/curriculum') ? null : 'kids-zone';
  if (path === '/lab' || path.startsWith('/lab/')) return 'graph-lab';
  return null;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

highlights.get('/', async (c) => {
  // Cached at the edge; never on this machine, so local tests see fresh numbers.
  const cache = isLocalRequest(c.req.url) ? null : caches.default;
  const key = new Request(new URL('/api/highlights?v=1', c.req.url).toString());
  const hit = await cache?.match(key);
  // A cached response's headers are read-only; copy it so later middleware (security headers) can add to them.
  if (hit) return new Response(hit.body, hit);

  const db = c.env.DB;
  const since = daysAgo(TRENDING_DAYS);
  const [learnerRows, viewRows, learners, countries] = await Promise.all([
    db.prepare("SELECT path, user_id FROM learner_page_activity WHERE day >= ? AND (path LIKE '/learn/%' OR path LIKE '/cambridge/%' OR path LIKE '/kids%' OR path LIKE '/lab%') GROUP BY path, user_id LIMIT 20000").bind(since).all<{ path: string; user_id: string }>(),
    db.prepare("SELECT path, SUM(views) AS views FROM traffic_daily WHERE day >= ? AND (path LIKE '/learn/%' OR path LIKE '/cambridge/%' OR path LIKE '/kids%' OR path LIKE '/lab%') GROUP BY path ORDER BY views DESC LIMIT 500").bind(since).all<{ path: string; views: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM users WHERE role != 'admin'").first<{ n: number }>(),
    db.prepare("SELECT COUNT(DISTINCT value) AS n FROM traffic_dims WHERE dim = 'country' AND value NOT IN ('', 'XX', 'T1', 'unknown')").first<{ n: number }>(),
  ]);

  // Trending = different signed-in learners using the course in the last two weeks; page views break ties.
  const people = new Map<string, Set<string>>();
  for (const r of learnerRows.results) {
    const k = courseKey(r.path);
    if (k) (people.get(k) ?? people.set(k, new Set()).get(k)!).add(r.user_id);
  }
  const views = new Map<string, number>();
  for (const r of viewRows.results) {
    const k = courseKey(r.path);
    if (k) views.set(k, (views.get(k) ?? 0) + r.views);
  }
  const trending = [...people.entries()]
    .map(([id, s]) => ({ id, learners: s.size, views: views.get(id) ?? 0 }))
    .filter((t) => t.learners >= MIN_LEARNERS)
    .sort((a, b) => b.learners - a.learners || b.views - a.views)
    .slice(0, 8)
    .map(({ id, learners: n }) => ({ id, learners: n }));

  const res = c.json({ trending, stats: { learners: learners?.n ?? 0, countries: countries?.n ?? 0 } });
  res.headers.set('cache-control', 'public, max-age=600');
  if (cache) c.executionCtx.waitUntil(cache.put(key, res.clone()));
  return res;
});

export default highlights;
