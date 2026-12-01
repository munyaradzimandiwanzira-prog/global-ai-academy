// End-to-end check of signed certificates against the local mock server (scripts/dev-mock.sh)
// started with CERT_SIGNING_JWK / CERT_SIGNING_KID in .dev.vars.
// Usage: npm run build && bash scripts/dev-mock.sh   then   node tests/e2e-certificates.mjs
import { execFileSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
const TRACK = 'ai-fundamentals'; // an AI track, so the certificate should expire after two years
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
// Arguments go straight to the process (no shell), so SQL text can't be read as shell syntax.
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'global_ai_academy', '--local', '--persist-to', '.wrangler/state', '--json', '--command', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const rows = (q) => JSON.parse(sql(q))[0].results;

function client() {
  let cookie = '';
  return async (method, path, body, raw = false) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', origin: BASE, cookie }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    if (raw) return { s: r.status, text: await r.text(), type: r.headers.get('content-type') };
    let j = null; try { j = await r.json(); } catch {}
    return { s: r.status, j };
  };
}

const id = Date.now();
const learner = client(), guest = client();
let r = await learner('POST', '/api/auth/signup', { acceptTerms: true, name: 'Rudo Moyo', email: `rudo${id}@example.com`, password: 'Passw0rd1', level: 'beginner' });
ok(r.s === 200 || r.s === 201, 'learner signs up');
const userId = r.j.user.id;
sql(`UPDATE users SET plan = 'plus', plan_expires_at = '2099-01-01T00:00:00Z' WHERE id = '${userId}'`);
sql(`INSERT INTO progress (user_id, track_id, lesson_slug, status) VALUES ${Array.from({ length: 12 }, (_, i) => `('${userId}', '${TRACK}', 'lesson-${i}', 'completed')`).join(',')}`);

// Learn the answers: the review after each attempt shows where the right option was, and the
// stored option order maps that back to the question's original answer.
const known = new Map();
let passed = null;
for (let round = 0; round < 8 && !passed; round++) {
  sql(`DELETE FROM exam_attempts WHERE user_id = '${userId}'`); // skip the retake cooldown in tests
  const start = await learner('POST', `/api/exams/${TRACK}/start`);
  if (start.s !== 200) { ok(false, `exam starts (${start.s} ${JSON.stringify(start.j)})`); break; }
  const slots = JSON.parse(rows(`SELECT question_ids FROM exam_attempts WHERE id = '${start.j.attemptId}'`)[0].question_ids);
  const answers = {};
  for (const s of slots) answers[s.id] = known.has(s.id) ? s.order.indexOf(known.get(s.id)) : 0;
  const sub = await learner('POST', `/api/exams/${TRACK}/submit`, { attemptId: start.j.attemptId, answers });
  for (const rv of sub.j.review) { const s = slots.find((x) => x.id === rv.id); if (s && rv.answer >= 0) known.set(rv.id, s.order[rv.answer]); }
  if (sub.j.passed) passed = sub.j;
}
ok(!!passed, 'learner passes the exam');
const cert = passed?.certificate;
ok(cert?.signed === true, 'certificate is signed on issue');
ok(!!cert?.validUntil && cert.validUntil.slice(0, 4) === String(new Date().getUTCFullYear() + 2), 'AI certificate expires in two years');

// Public verification by code
r = await guest('GET', `/api/exams/certificates/verify/${cert.id}`);
ok(r.s === 200 && r.j.certificate.status === 'valid', 'verify page reports valid');
ok(!JSON.stringify(r.j).includes('@example.com'), 'verify response holds no email address');

// The learner downloads the signed file; anyone can check it without the code
r = await learner('GET', `/api/exams/certificates/${cert.id}/credential`, null, true);
ok(r.s === 200 && r.type?.includes('vc+jwt') && r.text.split('.').length === 3, 'learner downloads the signed credential');
const jwt = r.text;
r = await guest('GET', `/api/exams/certificates/${cert.id}/credential`, null, true);
ok(r.s === 404, 'a stranger cannot download someone else\'s credential file');
r = await guest('POST', '/api/exams/certificates/verify', { credential: jwt });
ok(r.j?.status === 'valid' && r.j.certificate.name === 'Rudo Moyo', 'the file verifies on its own');

// Tampering with the file is caught
const [h, p, s] = jwt.split('.');
const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
payload.credentialSubject.name = 'Someone Else'; // the learner may already have 100%, so change the name
r = await guest('POST', '/api/exams/certificates/verify', { credential: [h, Buffer.from(JSON.stringify(payload)).toString('base64url'), s].join('.') });
ok(r.j?.status === 'invalid', 'an edited file is rejected');

// Tampering with the database record is caught too
sql(`UPDATE certificates SET credential_jwt = '${[h, Buffer.from(JSON.stringify(payload)).toString('base64url'), s].join('.')}' WHERE id = '${cert.id}'`);
r = await guest('GET', `/api/exams/certificates/verify/${cert.id}`);
ok(r.j?.certificate?.status === 'invalid', 'an edited stored credential reports invalid');
sql(`UPDATE certificates SET credential_jwt = '${jwt}' WHERE id = '${cert.id}'`);

// Revocation: only admins, and the file stops passing
r = await learner('POST', `/api/admin/certificates/${cert.id}/revoke`, { reason: 'Test revoke' });
ok(r.s === 403, 'a learner cannot revoke');
sql(`UPDATE certificates SET status = 'revoked', revoked_at = '2026-12-01T00:00:00Z', revoke_reason = 'Cheating confirmed' WHERE id = '${cert.id}'`);
r = await guest('GET', `/api/exams/certificates/verify/${cert.id}`);
ok(r.j?.certificate?.status === 'revoked' && r.j.certificate.revokedReason === 'Cheating confirmed', 'verify page reports revoked with the reason');
r = await guest('POST', '/api/exams/certificates/verify', { credential: jwt });
ok(r.j?.status === 'revoked', 'a revoked certificate\'s file no longer passes');

// Legacy certificates (issued before signing) still verify as genuine
sql(`INSERT INTO certificates (id, user_id, track_id, name, score) VALUES ('GAA-LEGA-CY${id % 100}', '${userId}', 'python', 'Rudo Moyo', 81)`);
r = await guest('GET', `/api/exams/certificates/verify/GAA-LEGA-CY${id % 100}`);
ok(r.j?.certificate?.status === 'unsigned', 'legacy certificate verifies as genuine but unsigned');

// Public keys and issuer profile
r = await guest('GET', '/.well-known/jwks.json');
ok(r.s === 200 && r.j.keys.length >= 1 && !('d' in r.j.keys[0]), 'public keys are published without the private part');
r = await guest('GET', '/issuers/gaia');
ok(r.j?.name === 'Global Artificial Intelligence Academy', 'issuer profile names the academy');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
