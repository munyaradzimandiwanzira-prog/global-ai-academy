// End-to-end checks for Zuva's voice: the Realtime model, voice choice, MP3 output, caching and validation.
// Needs the built worker on wrangler dev with the OpenAI mock (npm run build && bash scripts/dev-mock.sh).
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute global_ai_academy --local --persist-to .wrangler/state --json --command ${JSON.stringify(q)}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[0]?.results ?? [];
sql('DELETE FROM rate_limits');
const log = async () => (await (await fetch('http://127.0.0.1:9911/log')).json()).filter((e) => e.api === 'realtime');
const speak = async (body) => {
  const r = await fetch(`${BASE}/api/esl/speak`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify(body) });
  return { s: r.status, type: r.headers.get('content-type'), cache: r.headers.get('x-cache'), b: new Uint8Array(await r.arrayBuffer()) };
};
const isMp3 = (b) => b.length > 500 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0;
const stamp = Date.now();

console.log('\nZuva\'s voice');
const before = (await log()).length;
let r = await speak({ text: `Hello, I am Zuva ${stamp}.`, accent: 'gb', pace: 'secondary', voice: 'cedar' });
ok(r.s === 200 && r.type === 'audio/mpeg', 'speaks with a chosen voice');
ok(isMp3(r.b), `returns real MP3 audio encoded from the Realtime stream (${r.b.length} bytes)`);
let calls = await log();
const last = calls.at(-1);
ok(calls.length === before + 1 && last?.model === 'gpt-realtime-2.1-mini', 'uses gpt-realtime-2.1-mini');
ok(last?.voice === 'cedar' && last?.format?.rate === 24000, 'asks for the chosen voice at 24 kHz');
ok(/word for word/.test(last?.instructions ?? '') && /British/i.test(last?.instructions ?? ''), 'tells the model to read verbatim, in the right accent');
ok(last?.text === `Hello, I am Zuva ${stamp}.`, 'sends exactly the text');

r = await speak({ text: `Hello, I am Zuva ${stamp}.`, accent: 'gb', pace: 'secondary', voice: 'cedar' });
ok(r.s === 200 && r.cache === 'hit' && (await log()).length === before + 1, 'the same clip is served from the cache');

r = await speak({ text: `Hello, I am Zuva ${stamp}.`, accent: 'gb', pace: 'secondary' });
calls = await log();
ok(r.s === 200 && calls.at(-1)?.voice === 'marin' && calls.length === before + 2, 'a different voice is a different clip; default is marin');

ok((await speak({ text: 'Hi', accent: 'gb', pace: 'secondary', voice: 'nova' })).s === 400, 'a voice the model doesn\'t have is refused');

r = await speak({ text: `FAILVOICE ${stamp}`, accent: 'us', pace: 'primary', voice: 'sage' });
ok(r.s === 200 && r.type === 'audio/mpeg', 'if the Realtime call fails, the retiring speech model still answers (until 6 Jan 2027)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
