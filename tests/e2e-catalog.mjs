// End-to-end checks for the home page highlights (trending, stats) and the newsletter.
// Needs the built worker on wrangler dev (npm run build && bash scripts/dev-mock.sh).
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute global_ai_academy --local --persist-to .wrangler/state --json --command ${JSON.stringify(q)}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[0]?.results ?? [];
sql('DELETE FROM rate_limits');
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', origin: BASE, cookie, 'user-agent': 'Mozilla/5.0 (e2e)' }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j };
  };
}
const stamp = Date.now();
const anon = client();

console.log('\nHome page highlights');
let r = await anon('GET', '/api/highlights');
ok(r.s === 200 && Array.isArray(r.j.trending) && typeof r.j.stats.learners === 'number', 'public highlights load without an account');
const track = 'statistics';
const before = r.j.trending.find((t) => t.id === track)?.learners ?? 0;
for (let i = 0; i < 3; i++) {
  const u = client();
  await u('POST', '/api/auth/signup', { name: 'Trend Learner', email: `trend${stamp}-${i}@example.com`, password: 'Passw0rd1x', acceptTerms: true });
  await u('POST', '/api/t', { p: `/learn/${track}/intro`, v: 'abcdef123456' });
  sql('DELETE FROM rate_limits');
}
r = await anon('GET', '/api/highlights');
ok((r.j.trending.find((t) => t.id === track)?.learners ?? 0) >= before + 3, 'three learners using a course make it trend');
ok(r.j.trending.every((t) => t.learners >= 3), 'nothing trends with fewer than three learners');
ok(!JSON.stringify(r.j).includes('@'), 'no personal details in the public numbers');

console.log('\nNewsletter');
const email = `news${stamp}@example.com`;
r = await anon('POST', '/api/newsletter', { email: email.toUpperCase(), source: '/' });
ok(r.s === 200 && r.j.ok && r.j.devUrl?.includes('/newsletter/confirm?token='), 'signing up sends a confirmation link');
ok(sql(`SELECT status FROM newsletter_subscribers WHERE email = '${email}'`)[0]?.status === 'pending', 'the address waits as pending (stored lower-case)');
const token = new URL(r.j.devUrl).searchParams.get('token');
const again = await anon('POST', '/api/newsletter', { email, source: '/' });
ok(again.s === 200 && again.j.ok && !again.j.devUrl, 'signing up twice in a row sends no second email but answers the same');
ok((await anon('POST', '/api/newsletter', { email: 'not-an-email' })).s === 400, 'a bad address is refused');
ok((await anon('POST', '/api/newsletter/confirm', { token: 'x'.repeat(32) })).s === 400, 'a wrong code is refused');
r = await anon('POST', '/api/newsletter/confirm', { token });
ok(r.s === 200 && sql(`SELECT status FROM newsletter_subscribers WHERE email = '${email}'`)[0]?.status === 'confirmed', 'pressing confirm puts the address on the list');
ok((await anon('POST', '/api/newsletter/confirm', { token })).s === 400, 'a used link can’t be used again');
r = await anon('POST', '/api/newsletter', { email, source: '/' });
ok(r.s === 200 && !r.j.devUrl, 'an address already on the list gets the same answer and no email');

const u = client();
const uEmail = `newsuser${stamp}@example.com`;
await u('POST', '/api/auth/signup', { name: 'News User', email: uEmail, password: 'Passw0rd1x', acceptTerms: true });
const sub = await u('POST', '/api/newsletter', { email: uEmail });
await u('POST', '/api/newsletter/confirm', { token: new URL(sub.j.devUrl).searchParams.get('token') });
r = await u('GET', '/api/account/export');
ok(r.j.newsletter?.status === 'confirmed', 'the newsletter sign-up is in the data download');
await u('POST', '/api/account/delete', { password: 'Passw0rd1x', confirm: 'DELETE' });
ok(sql(`SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE email = '${uEmail}'`)[0]?.n === 0, 'deleting the account removes the sign-up');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
