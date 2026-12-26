// End-to-end: Security Watch (local only). The dev Worker reads security feeds and the AI from the
// mocks in tests/mock/openai-mock.mjs, and logs emails (sign-in codes, admin alerts) to the dev log.
//   npm run build && bash scripts/dev-mock.sh > /tmp/dev.log 2>&1 &   then   node tests/e2e-secwatch.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
const MOCK = 'http://127.0.0.1:9911';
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
const mode = (m) => fetch(`${MOCK}/secwatch-mode/${m}`);
const emails = () => readFileSync(LOG, 'utf8').split('[email:dev]');
// The emailed sign-in code, rebuilt digit by digit so nothing but six digits leaves the log file.
const lastCode = (email) => {
  const raw = /sign-in code is (\d{6})/.exec(emails().filter((b) => b.includes(`to=${email}`)).at(-1) ?? '')?.[1] ?? '';
  return [...raw].map((d) => '0123456789'.charAt('0123456789'.indexOf(d))).join('');
};
const alerts = () => emails().filter((b) => /Security Watch/.test(b) && /admin\/security/.test(b)).length;
const cookieOf = (setCookie) => (setCookie ?? '').split(/,(?=\s*\w+=)/).map((c) => c.split(';')[0].trim()).join('; ');
const reset = () => sql("DELETE FROM sec_items; DELETE FROM sec_briefs; DELETE FROM sec_lessons; DELETE FROM sec_runs; DELETE FROM settings WHERE key = 'secwatch'; DELETE FROM rate_limits");

reset();
await mode('good');

// 1. Off by default: the morning cron does nothing at all.
await fetch(`${BASE}/cdn-cgi/handler/scheduled?cron=41+5+*+*+*`);
await wait(1500);
ok((await call('GET', '/api/security/briefs')).j.items?.length === 0, 'stopped by default: the cron publishes nothing');

// 2. Admin routes are closed to visitors and learners.
const stamp = Date.now();
const admin = `sadmin-${stamp}@example.com`, learner = `slearner-${stamp}@example.com`, password = 'Passw0rd1x-strong';
const lc = cookieOf((await call('POST', '/api/auth/signup', { name: 'Lee Learner', email: learner, password, acceptTerms: true })).cookie);
ok((await call('GET', '/api/security/admin/status')).status === 401, 'visitors cannot see the admin status');
ok((await call('PUT', '/api/security/admin/flags', { enabled: true }, lc)).status === 403, 'learners cannot switch it on');
ok((await call('POST', '/api/security/admin/run', {}, lc)).status === 403, 'learners cannot run it');

await call('POST', '/api/auth/signup', { name: 'Ada Admin', email: admin, password, acceptTerms: true });
sql(`UPDATE users SET role = 'admin', mfa_enabled_at = '2026-12-01T00:00:00Z' WHERE email = '${admin}'`);
const lg = await call('POST', '/api/auth/login', { email: admin, password });
await wait(400);
const v = await call('POST', '/api/auth/mfa/verify', { challenge: lg.j.challenge, code: lastCode(admin) });
const ac = cookieOf(v.cookie);
ok(v.status === 200 && v.j.user.role === 'admin', 'admin signs in');

let st = await call('GET', '/api/security/admin/status', null, ac);
ok(st.j.flags.enabled === false && st.j.flags.mode === 'approve' && st.j.flags.postFacebook === false, 'defaults: stopped, approval mode, no posting');
ok((await call('POST', '/api/security/admin/run', { day: '2026-12-20' }, ac)).j.status === 'stopped', 'run now does nothing while stopped');
ok((await call('PUT', '/api/security/admin/flags', { mode: 'yolo' }, ac)).status === 400, 'invalid switch values are refused');

// 3. Approval mode: collect, write, check, hold, email the admin.
let a0 = alerts();
await call('PUT', '/api/security/admin/flags', { enabled: true }, ac);
let r = await call('POST', '/api/security/admin/run', { day: '2026-12-20' }, ac);
ok(r.j.status === 'held', `approval mode holds the briefing (${r.j.status})`);
await wait(300);
ok(alerts() > a0, 'the admin is emailed that a briefing is waiting');
ok((await call('GET', '/api/security/briefs/2026-12-20')).status === 404, 'a held briefing is not public');
const mlog = await (await fetch(`${MOCK}/log`)).json();
const sw = mlog.filter((e) => e.api === 'secwatch').at(-1);
ok(sw?.ids.length >= 3, `the briefing was written from ${sw?.ids.length} collected items`);
const runs = (await call('GET', '/api/security/admin/status', null, ac)).j.runs;
ok(runs.some((x) => x.stage === 'collect' && /failed: .*krebs/.test(x.detail)), 'a source that fails is skipped and logged, the rest still work');
const held = (await call('GET', '/api/security/admin/briefs/2026-12-20', null, ac)).j.brief;
ok(held.problems.length === 0, 'the briefing passed its checks');
ok(!/spam\.example/.test(held.brief.posts.facebook) && (held.brief.posts.facebook.match(/https?:\/\/\S+/g) ?? []).every((u) => u === 'https://skurulearning.com/security/2026-12-20') && /https:\/\/skurulearning\.com\/security\/2026-12-20(\s|$)/.test(held.brief.posts.facebook), 'posts drop model links and carry our link');
ok(/Made with AI/.test(held.brief.posts.linkedin) && /Link in bio/.test(held.brief.posts.instagram), 'posts disclose AI; the Instagram story points to the bio');
ok(held.sources.every((s) => /^https:\/\//.test(s.url)), 'every story links to its source');
const srcOf = (st) => held.sources.find((s) => s.id === st.itemId)?.title ?? '';
ok(/skill/i.test(srcOf(held.brief.stories[0])) && /VPN|CVE/i.test(srcOf(held.brief.stories[1])), 'each story cites the report it is about');

// 4. Publish: the briefing and its lesson go public.
ok((await call('POST', '/api/security/admin/briefs/2026-12-20/publish', {}, ac)).status === 200, 'admin approves and publishes');
const pub = await call('GET', '/api/security/briefs/2026-12-20');
ok(pub.status === 200 && pub.j.brief.brief.headline && pub.j.brief.problems === undefined, 'the briefing is public, without internal check notes');
const course = (await call('GET', '/api/security/course')).j.lessons;
ok(course.length === 1 && course[0].quiz.length === 1, 'the lesson joined the course; the invalid quiz question was dropped');
ok((await call('GET', '/api/security/briefs')).j.items.length === 1, 'the hub lists it');

// 5. Take down, then the master stop blocks publishing.
ok((await call('POST', '/api/security/admin/briefs/2026-12-20/unpublish', {}, ac)).status === 200, 'admin takes it down');
ok((await call('GET', '/api/security/briefs/2026-12-20')).status === 404 && (await call('GET', '/api/security/course')).j.lessons.length === 0, 'taken down: the briefing and lesson are gone');
await call('PUT', '/api/security/admin/flags', { enabled: false }, ac);
ok((await call('POST', '/api/security/admin/briefs/2026-12-20/publish', {}, ac)).status === 400, 'nothing can be published while stopped');

// 6. Failed checks: an invented number and a pipe-to-shell step are caught, nothing goes out.
reset(); await mode('bad');
await call('PUT', '/api/security/admin/flags', { enabled: true, mode: 'auto' }, ac);
a0 = alerts();
r = await call('POST', '/api/security/admin/run', { day: '2026-12-21' }, ac);
ok(r.j.status === 'failed' && r.j.problems.some((p) => /25000/.test(p)) && r.j.problems.some((p) => /shell|pipe/i.test(p)), `failed checks stop it (${(r.j.problems || []).join(' | ')})`);
ok((await call('GET', '/api/security/briefs/2026-12-21')).status === 404 && (await call('GET', '/api/security/course')).j.lessons.length === 0, 'even in auto mode a failed briefing publishes nothing');
await wait(300);
ok(alerts() > a0, 'the admin is emailed about the failure');
ok((await call('POST', '/api/security/admin/briefs/2026-12-21/publish', {}, ac)).status === 400, 'a failed briefing cannot be published by hand');

// 7a. A story that cites the wrong report is caught.
reset(); await mode('mismatch');
await call('PUT', '/api/security/admin/flags', { enabled: true, mode: 'auto' }, ac);
r = await call('POST', '/api/security/admin/run', { day: '2026-12-23' }, ac);
ok(r.j.status === 'failed' && r.j.problems.some((p) => /does not match its cited source/.test(p)), 'a story linked to the wrong source fails the checks');

// 7. Junk from the model fails closed too.
reset(); await mode('junk');
await call('PUT', '/api/security/admin/flags', { enabled: true, mode: 'auto' }, ac);
ok((await call('POST', '/api/security/admin/run', { day: '2026-12-22' }, ac)).j.status === 'failed', 'a malformed briefing fails closed');

// 8. Auto mode, through the real cron path.
reset(); await mode('good');
await call('PUT', '/api/security/admin/flags', { enabled: true, mode: 'auto' }, ac);
await fetch(`${BASE}/cdn-cgi/handler/scheduled?cron=41+5+*+*+*`);
let tries = 0, items;
do { await wait(1500); items = (await call('GET', '/api/security/briefs')).j.items; } while (!items?.length && ++tries < 20);
ok(items?.length === 1, 'auto mode: the morning cron publishes by itself');
ok((await call('GET', '/api/security/course')).j.lessons.length === 1, 'auto mode: the course updated itself');
await fetch(`${BASE}/cdn-cgi/handler/scheduled?cron=41+5+*+*+*`);
await wait(2500);
ok((await call('GET', '/api/security/briefs')).j.items.length === 1, 'a second cron the same day does not run again');

// 9. Every switch change and run is in the audit log.
const audited = JSON.parse(execSync(`npx wrangler d1 execute global_ai_academy --local --persist-to .wrangler/state --json --command ${JSON.stringify("SELECT action, COUNT(*) AS n FROM audit_log WHERE action LIKE 'secwatch.%' GROUP BY action")}`, { encoding: 'utf8' }))[0].results;
const n = (a) => audited.find((x) => x.action === a)?.n ?? 0;
ok(n('secwatch.flags') >= 5 && n('secwatch.run') >= 4 && n('secwatch.publish') >= 1 && n('secwatch.unpublish') >= 1, `admin actions are audited (${audited.map((x) => `${x.action}:${x.n}`).join(', ')})`);

await call('PUT', '/api/security/admin/flags', { enabled: false, mode: 'approve' }, ac);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
