// End-to-end checks for the sign-up wall and learner activity.
// Needs the built worker on wrangler dev (npm run build && bash scripts/dev-mock.sh).
import { execFileSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'global_ai_academy', '--local', '--persist-to', '.wrangler/state', '--json', '--command', q], { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[0]?.results ?? [];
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
const page = `/learn/wall-test-${stamp}`;
const day = new Date().toISOString().slice(0, 10);
const guest = client();

console.log('\nSign-up wall');
let r = await guest('POST', '/api/t/wall', { p: page, v: 'abcdef123456' });
ok(r.s === 204, 'a guest seeing the wall is counted');
ok(sql(`SELECT shown, signups FROM signup_wall WHERE day = '${day}' AND path = '${page}'`)[0]?.shown === 1, 'the wall count is stored for that page');

const email = `wall${stamp}@example.com`;
r = await guest('POST', '/api/auth/signup', { name: 'Wall Learner', email, password: 'Passw0rd1x', acceptTerms: true, from: page });
ok(r.s === 201, 'signing up from the wall works');
ok(sql(`SELECT signups FROM signup_wall WHERE day = '${day}' AND path = '${page}'`)[0]?.signups === 1, 'the sign-up is credited to the page that asked');
ok((await guest('POST', '/api/t/wall', { p: page, v: 'abcdef123456' })).s === 204 && sql(`SELECT shown FROM signup_wall WHERE day = '${day}' AND path = '${page}'`)[0]?.shown === 1, 'signed-in users are never counted as seeing the wall');

console.log('\nLearner activity');
const uid = r.j.user.id;
await guest('POST', '/api/t', { p: '/tutorials', v: 'abcdef123456' });
await guest('POST', '/api/t', { p: '/learn/python', v: 'abcdef123456', dp: '/tutorials', d: 65000 });
await guest('POST', '/api/t', { p: '/learn/python', v: 'abcdef123456', dp: '/learn/python', d: 120000, x: true });
const rows = Object.fromEntries(sql(`SELECT path, views, ms FROM learner_page_activity WHERE user_id = '${uid}'`).map((x) => [x.path, x]));
ok(rows['/tutorials']?.views === 1 && rows['/tutorials']?.ms === 65000, 'views and time on page are recorded for the learner');
ok(rows['/learn/python']?.views === 1 && rows['/learn/python']?.ms === 120000, 'closing the tab adds time without counting another view');
ok((await guest('POST', '/api/t', { p: '/x', v: 'abcdef123456', dp: '/x', d: 99_999_999 })).s === 400, 'impossible durations are refused');

const anon = client();
await anon('POST', '/api/t', { p: '/pricing', v: 'zzzzzz123456', dp: '/', d: 5000 });
ok(sql(`SELECT COUNT(*) AS n FROM learner_page_activity WHERE path = '/' AND ms = 5000`)[0]?.n === 0, 'guests get anonymous counts only, never per-person activity');

r = await guest('GET', '/api/account/export');
ok(r.s === 200 && Array.isArray(r.j.pagesVisited) && r.j.pagesVisited.length === 2, 'learner activity is in the data download');

r = await guest('POST', '/api/account/delete', { password: 'Passw0rd1x', confirm: 'DELETE' });
ok(r.s === 200 && sql(`SELECT COUNT(*) AS n FROM learner_page_activity WHERE user_id = '${uid}'`)[0]?.n === 0, 'learner activity is deleted with the account');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
