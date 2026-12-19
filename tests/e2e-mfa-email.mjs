// End-to-end: admins get their sign-in code by email at each login (local only; the dev Worker logs
// emails instead of sending them, so the code is read from the dev log).
//   npm run build && bash scripts/dev-mock.sh > /tmp/dev.log 2>&1 &   then   node tests/e2e-mfa-email.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
const LOG = process.env.DEV_LOG ?? '/tmp/dev.log';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const sql = (q) => execSync(`npx wrangler d1 execute global_ai_academy --local --persist-to .wrangler/state --command ${JSON.stringify(q)}`, { stdio: 'ignore' });
const post = async (path, body, cookie) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'user-agent': 'Mozilla/5.0 (e2e)', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, j: await r.json().catch(() => ({})), cookie: r.headers.get('set-cookie') };
};
const lastCode = (email) => {
  const log = readFileSync(LOG, 'utf8');
  const blocks = log.split('[email:dev]').filter((b) => b.includes(`to=${email}`) && b.includes('sign-in code is'));
  return /sign-in code is (\d{6})/.exec(blocks.at(-1) ?? '')?.[1];
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

sql('DELETE FROM rate_limits');
const stamp = Date.now();
const admin = `admin-${stamp}@example.com`, learner = `learner-${stamp}@example.com`, password = 'Passw0rd1x-strong';
for (const email of [admin, learner]) await post('/api/auth/signup', { name: email.startsWith('admin') ? 'Ada Admin' : 'Lee Learner', email, password, acceptTerms: true });
sql(`UPDATE users SET role = 'admin', mfa_enabled_at = '2026-12-01T00:00:00Z' WHERE email = '${admin}'`);
sql(`UPDATE users SET mfa_enabled_at = '2026-12-01T00:00:00Z' WHERE email = '${learner}'`);

// 1. Admin signs in: the second step is required and a code is emailed.
let r = await post('/api/auth/login', { email: admin, password });
ok(r.status === 200 && r.j.mfaRequired && r.j.emailedTo === `a•••${admin.split('@')[0].slice(-1)}@example.com`, `login asks for a code and says where it was emailed (${r.j.emailedTo})`);
ok(!r.cookie?.includes('session'), 'no session before the second step');
const ch1 = r.j.challenge;
await wait(400);
const code1 = lastCode(admin);
ok(/^\d{6}$/.test(code1 ?? ''), 'the email carries a 6-digit code');

// 2. A wrong code is refused, the right one signs in, and the code can't be reused.
r = await post('/api/auth/mfa/verify', { challenge: ch1, code: code1 === '000000' ? '111111' : '000000' });
ok(r.status === 400, 'a wrong code is refused');
r = await post('/api/auth/mfa/verify', { challenge: ch1, code: code1 });
ok(r.status === 200 && r.j.user?.role === 'admin', 'the emailed code signs the admin in');
r = await post('/api/auth/mfa/verify', { challenge: ch1, code: code1 });
ok(r.status === 401, 'the same code cannot be used twice');

// 3. A new sign-in gets a new code; the old code does not work for it.
r = await post('/api/auth/login', { email: admin, password });
const ch2 = r.j.challenge;
await wait(400);
const code2 = lastCode(admin);
ok(code2 && code2 !== code1, 'each sign-in gets a fresh code');
r = await post('/api/auth/mfa/verify', { challenge: ch2, code: code1 });
ok(r.status === 400, 'a code from an earlier sign-in is refused');

// 4. Resend: refused within 30 seconds, then a new code replaces the old one.
r = await post('/api/auth/mfa/email', { challenge: ch2 });
ok(r.status === 400, 'resend is refused within 30 seconds');
console.log('       (waiting 31 s for the resend window)');
await wait(31_000);
r = await post('/api/auth/mfa/email', { challenge: ch2 });
ok(r.status === 200 && r.j.emailedTo, 'resend works after 30 seconds');
await wait(400);
const code3 = lastCode(admin);
ok(code3 && code3 !== code2, 'the resent code is new');
r = await post('/api/auth/mfa/verify', { challenge: ch2, code: code2 });
ok(r.status === 400, 'the replaced code no longer works');
r = await post('/api/auth/mfa/verify', { challenge: ch2, code: code3 });
ok(r.status === 200, 'the newest code signs in');

// 5. Learners with two-step login keep using their app only.
r = await post('/api/auth/login', { email: learner, password });
ok(r.status === 200 && r.j.mfaRequired && !r.j.emailedTo, 'non-admins are not emailed codes');
r = await post('/api/auth/mfa/email', { challenge: r.j.challenge });
ok(r.status === 400, 'non-admins cannot request email codes');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
