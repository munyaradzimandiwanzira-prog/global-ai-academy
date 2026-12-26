import { Hono } from 'hono';
import { ISSUER } from '@shared/config';
import { appBase } from './lib/urls';
import { issuerProfile, publicJwks } from './lib/credentials';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv } from './app';
import { HttpError } from './lib/errors';
import { sessionMiddleware, csrfMiddleware } from './lib/session';
import { sweep } from './lib/ratelimit';
import auth from './routes/auth';
import me from './routes/me';
import ai from './routes/ai';
import classrooms from './routes/classrooms';
import exams from './routes/exams';
import admin from './routes/admin';
import payments from './routes/payments';
import stripeBilling from './routes/stripe-billing';
import pub from './routes/public';
import projects from './routes/projects';
import capstones from './routes/capstones';
import content from './routes/content';
import account from './routes/account';
import zuva from './routes/zuva';
import esl from './routes/esl';
import maths from './routes/maths';
import lang from './routes/lang';
import testsRoutes from './routes/tests';
import messagesRoutes from './routes/messages';
import coursesRoutes from './routes/courses';
import mcp from './routes/mcp';
import teach from './routes/teach';
import adminConsole from './routes/admin-console';
import notifications from './routes/notifications';
import traffic from './routes/traffic';
import highlights from './routes/highlights';
import newsletter from './routes/newsletter';
import papers from './routes/papers';
import skills from './routes/skills';
import secwatch from './routes/secwatch';
import { runSecWatch } from './lib/secwatch';
import { runDailyPapers } from './lib/papers';
import { sandboxResponse } from './sandbox';
import { withRanges } from './lib/ranges';

const app = new Hono<AppEnv>();

app.use('/api/*', secureHeaders({ crossOriginResourcePolicy: 'same-origin', referrerPolicy: 'strict-origin-when-cross-origin' }));
const tooLarge = (c: Parameters<Parameters<typeof bodyLimit>[0]['onError'] & {}>[0]) => c.json({ error: { code: 'too_large', message: 'Request is too large.' } }, 413);
// Dictation uploads short audio clips; everything else stays small.
app.use('/api/zuva/transcribe', bodyLimit({ maxSize: 4.5 * 1024 * 1024, onError: tooLarge }));
app.use('/api/esl/hear', bodyLimit({ maxSize: 1.6 * 1024 * 1024, onError: tooLarge }));
app.use('/api/skills/submit', bodyLimit({ maxSize: 640 * 1024, onError: tooLarge }));
app.use('/api/*', async (c, next) => (c.req.path === '/api/zuva/transcribe' || c.req.path === '/api/esl/hear' || c.req.path === '/api/skills/submit' ? next() : bodyLimit({ maxSize: 128 * 1024, onError: tooLarge })(c, next)));
app.use('/api/*', csrfMiddleware);
app.use('/api/*', sessionMiddleware);
app.use('/api/*', async (c, next) => {
  await next();
  if (!c.res.headers.has('cache-control')) c.res.headers.set('cache-control', 'no-store');
  // Housekeeping on ~1% of requests keeps D1 tidy without a cron trigger.
  if (Math.random() < 0.01) c.executionCtx.waitUntil(sweep(c.env.DB).catch(() => {}));
});

app.route('/api/auth', auth);
app.route('/api/me', me);
app.route('/api/ai', ai);
app.route('/api/classrooms', classrooms);
app.route('/api/exams', exams);
app.route('/api/admin', admin);
app.route('/api/admin', adminConsole);
app.route('/api/payments/stripe', stripeBilling);
app.route('/api/payments', payments);
app.route('/api/projects', projects);
app.route('/api/capstones', capstones);
app.route('/api/content', content);
app.route('/api/account', account);
app.route('/api/zuva', zuva);
app.route('/api/esl', esl);
app.route('/api/maths', maths);
app.route('/api/lang', lang);
app.route('/api/tests', testsRoutes);
app.route('/api/messages', messagesRoutes);
app.route('/api/courses', coursesRoutes);
app.route('/api/mcp', mcp);
app.route('/api/teach', teach);
app.route('/api/notifications', notifications);
app.route('/api/t', traffic);
app.route('/api/highlights', highlights);
app.route('/api/newsletter', newsletter);
app.route('/api/papers', papers);
app.route('/api/skills', skills);
app.route('/api/security', secwatch);
app.route('/api', pub);

app.get('/sandbox/preview', () => sandboxResponse());

// Public keys that verify certificates, and the issuing organisation's profile. Anyone holding a
// certificate file can check it against these without contacting the academy.
app.get('/.well-known/jwks.json', (c) => {
  c.header('cache-control', 'public, max-age=3600');
  c.header('access-control-allow-origin', '*');
  return c.json(publicJwks(c.env));
});
app.get(ISSUER.path, (c) => {
  c.header('cache-control', 'public, max-age=3600');
  c.header('access-control-allow-origin', '*');
  return c.json(issuerProfile(appBase(c.req.url, c.env.APP_URL)));
});

// Media needs byte ranges for seeking and for Safari on iOS; the assets layer only sends whole files.
// Files under /videos/ are versioned by name (tour-v2.mp4), so they can be cached for a year.
app.on(['GET', 'HEAD'], '/videos/*', async (c) => {
  const url = new URL(c.req.url);
  const asset = await c.env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
  if (asset.headers.get('content-type')?.startsWith('text/html')) return new Response('Not found', { status: 404 });
  return withRanges(c.req.raw, asset, 'public, max-age=31536000, immutable');
});

// Built files under /assets/ carry a content hash in their names and are cached for a year. A name
// that doesn't exist (an old tab after a deploy, or the seconds while a deploy rolls out) must get a
// real 404 that is never cached. Without this, the SPA fallback answered with index.html *and* the
// year-long immutable cache from _headers, so the browser kept that wrong answer and the page could
// never load again ("A new version is available" on every reload).
app.on(['GET', 'HEAD'], '/assets/*', async (c) => {
  const asset = await c.env.ASSETS.fetch(c.req.raw);
  if (asset.status === 404 || asset.headers.get('content-type')?.startsWith('text/html')) {
    return new Response(c.req.method === 'HEAD' ? null : 'Not found', {
      status: 404,
      headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' },
    });
  }
  const res = new Response(asset.body, asset);
  if (res.status === 200) res.headers.set('cache-control', 'public, max-age=31536000, immutable');
  res.headers.set('x-content-type-options', 'nosniff');
  return res;
});

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) return c.json({ error: { code: 'not_found', message: 'Unknown API route.' } }, 404);
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json({ error: { code: err.code, message: err.message, fields: err.fields } }, err.status as 400);
  }
  console.error('[unhandled]', c.req.method, c.req.path, err);
  return c.json({ error: { code: 'server_error', message: 'Something went wrong on our side. Try again in a moment.' } }, 500);
});

export default {
  fetch: app.fetch,
  /** Daily cron (wrangler.jsonc → triggers): collect and review the papers of the day. */
  async scheduled(event, env, ctx) {
    // 05:13 UTC: papers of the day. 05:41 UTC: Security Watch (it checks its own switches).
    if (event.cron === '41 5 * * *') ctx.waitUntil(runSecWatch(env).catch((e) => console.error('[secwatch] daily job failed', e)));
    else ctx.waitUntil(runDailyPapers(env).catch((e) => console.error('[papers] daily job failed', e)));
  },
} satisfies ExportedHandler<Env>;
