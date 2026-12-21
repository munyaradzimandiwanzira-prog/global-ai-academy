// End-to-end: papers of the day (local only). The dev Worker reads paper sources and the AI from
// the mocks in tests/mock/openai-mock.mjs, and logs emails (the admin's sign-in code) to the dev log.
//   npm run build && bash scripts/dev-mock.sh > /tmp/dev.log 2>&1 &   then   node tests/e2e-papers.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
const LOG = process.env.DEV_LOG ?? '/tmp/dev.log';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const sql = (q) => execSync(`npx wrangler d1 execute global_ai_academy --local --persist-to .wrangler/state --command ${JSON.stringify(q)}`, { stdio: 'ignore' });
const H = { 'content-type': 'application/json', origin: BASE, 'user-agent': 'Mozilla/5.0 (e2e)' };
const call = async (method, path, body, cookie) => {
  const r = await fetch(BASE + path, { method, headers: { ...H, ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, j: await r.json().catch(() => ({})), cookie: r.headers.get('set-cookie') };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lastCode = (email) => /sign-in code is (\d{6})/.exec(readFileSync(LOG, 'utf8').split('[email:dev]').filter((b) => b.includes(`to=${email}`)).at(-1) ?? '')?.[1];
const cookieOf = (setCookie) => (setCookie ?? '').split(/,(?=\s*\w+=)/).map((c) => c.split(';')[0].trim()).join('; ');

sql("DELETE FROM papers; DELETE FROM rate_limits");

// 1. The daily job (cron) collects from both sources and reviews the best candidates.
await fetch(`${BASE}/cdn-cgi/handler/scheduled?cron=13+5+*+*+*`);
let tries = 0, list;
do { await wait(1500); list = await call('GET', '/api/papers?sort=top'); } while (list.j.items?.length < 2 && ++tries < 20);
const ids = list.j.items.map((p) => p.id);
ok(ids.includes('2608.17981') && ids.includes('2612.05555'), `cron reviewed papers from Hugging Face and arXiv (${ids.join(', ')})`);
ok(!ids.includes('2612.01234'), 'a paper whose review came back malformed is not published');
const kv = list.j.items.find((p) => p.id === '2612.05555');
ok(kv.depth === 'abstract' && kv.topic === 'other', 'abstract-only review is labelled, unknown topic becomes "other"');

// 2. Public API: featured, list, filter, detail.
const f = await call('GET', '/api/papers/featured');
ok(f.j.paper?.id === '2608.17981' && f.j.paper.stars === 4 && f.j.paper.depth === 'full_text', `paper of the day is the best-rated (${f.j.paper?.id}, ${f.j.paper?.stars}★)`);
const d = await call('GET', '/api/papers/2612.05555');
ok(d.j.paper.review.scores.evidence.score === 3 && /Capped/.test(d.j.paper.review.scores.evidence.why), 'abstract-only evidence is capped at 3 and says why');
ok(d.j.paper.review.caveats.some((c) => /abstract/i.test(c)), 'abstract-only review carries a caveat');
const rec = (await call('GET', '/api/papers/2608.17981')).j.paper;
ok(JSON.stringify(rec.review.prerequisites) === JSON.stringify(['inference-engineering', 'transformers']), 'prerequisites keep only real Skuru tracks (no URLs)');
ok(rec.review.quiz.length === 1 && rec.review.quiz[0].options.length === 4, 'a malformed quiz question is dropped');
ok((await call('GET', '/api/papers/9999.99999')).status === 404, 'unknown paper is 404');
ok((await call('GET', '/api/papers/not-an-id')).status === 404, 'malformed id is 404');
ok((await call('GET', '/api/papers?topic=inference')).j.items.every((p) => p.topic === 'inference'), 'topic filter works');
ok((await call('GET', '/api/papers?topic=nope')).status === 400, 'unknown topic is refused');

// 3. Admin routes are closed to visitors and learners.
const stamp = Date.now();
const admin = `padmin-${stamp}@example.com`, learner = `plearner-${stamp}@example.com`, password = 'Passw0rd1x-strong';
const L = await call('POST', '/api/auth/signup', { name: 'Lee Learner', email: learner, password, acceptTerms: true });
const lc = cookieOf(L.cookie);
ok((await call('POST', '/api/papers/admin/collect', {})).status === 401, 'visitors cannot run the collector');
ok((await call('POST', '/api/papers/admin/collect', {}, lc)).status === 403, 'learners cannot run the collector');
ok((await call('PATCH', '/api/papers/admin/2608.17981', { hidden: true }, lc)).status === 403, 'learners cannot hide papers');

// 4. Admin: sign in (emailed code), collect, review on demand, hide and restore.
await call('POST', '/api/auth/signup', { name: 'Ada Admin', email: admin, password, acceptTerms: true });
sql(`UPDATE users SET role = 'admin', mfa_enabled_at = '2026-12-01T00:00:00Z' WHERE email = '${admin}'`);
const lg = await call('POST', '/api/auth/login', { email: admin, password });
await wait(400);
const v = await call('POST', '/api/auth/mfa/verify', { challenge: lg.j.challenge, code: lastCode(admin) });
const ac = cookieOf(v.cookie);
ok(v.status === 200 && v.j.user.role === 'admin', 'admin signs in');
const col = await call('POST', '/api/papers/admin/collect', {}, ac);
ok(col.status === 200 && col.j.found === 3, `collect now finds the candidates (${col.j.found})`);
const q = await call('GET', '/api/papers/admin/queue', null, ac);
ok(q.j.items.some((p) => p.id === '2612.01234' && p.status === 'new'), 'the queue shows waiting papers');
const rv = await call('POST', '/api/papers/admin/review', { id: '2612.01234' }, ac);
ok(rv.status === 200 && rv.j.error, 'review now reports a failed review instead of publishing it');
ok((await call('POST', '/api/papers/admin/review', { id: 'x' }, ac)).status === 400, 'review now validates the id');
ok((await call('PATCH', '/api/papers/admin/2608.17981', { hidden: true }, ac)).status === 200, 'admin hides a paper');
ok((await call('GET', '/api/papers/2608.17981')).status === 404, 'a hidden paper is gone from its page');
ok((await call('GET', '/api/papers/featured')).j.paper?.id === '2612.05555', 'the next best paper becomes paper of the day');
ok((await call('PATCH', '/api/papers/admin/2608.17981', { hidden: false }, ac)).status === 200, 'admin restores it');
ok((await call('GET', '/api/papers/featured')).j.paper?.id === '2608.17981', 'it is paper of the day again');

// 5. Pages: home panel, list, breakdown with quiz (screenshots for review).
const { chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs');
const b = await chromium.launch();
for (const scheme of ['dark', 'light']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme, reducedMotion: scheme === 'light' ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const panel = p.locator('section[aria-labelledby="paper-of-the-day"]');
  await panel.scrollIntoViewIfNeeded(); await wait(2500);
  ok(await panel.getByRole('heading', { name: /Recirculation/ }).count() > 0, `${scheme}: home shows the paper of the day`);
  await panel.screenshot({ path: `/tmp/papers-home-${scheme}.png` });
  await p.goto(BASE + '/papers', { waitUntil: 'networkidle' }); await wait(1500);
  ok(await p.locator('main li a[href^="/papers/"]').count() === 2, `${scheme}: /papers lists the reviewed papers`);
  await p.screenshot({ path: `/tmp/papers-list-${scheme}.png`, fullPage: true });
  await p.goto(BASE + '/papers/2608.17981', { waitUntil: 'networkidle' }); await wait(1500);
  await p.getByRole('button', { name: 'Prefill' }).click();
  ok(await p.getByText('You got 1 of 1.').count() === 1, `${scheme}: the quiz scores an answer`);
  ok(await p.locator('a[href="/learn/inference-engineering"]').count() === 1, `${scheme}: "learn first" links to Skuru courses`);
  ok(await p.locator('a[href^="/playground?lang=python#code="]').count() === 1, `${scheme}: try-it code opens in the playground`);
  await p.screenshot({ path: `/tmp/papers-detail-${scheme}.png`, fullPage: true });
  ok(!errors.length, `${scheme}: no page errors ${errors.join('; ')}`);
  await ctx.close();
}
await b.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
