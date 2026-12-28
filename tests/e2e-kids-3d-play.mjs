import { chromium } from 'playwright';
const B = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
if (!/127\.0\.0\.1|localhost/.test(B)) throw new Error('Local only.');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const H = { 'content-type': 'application/json', origin: B, 'user-agent': 'Mozilla/5.0 (e2e)' };
const su = await fetch(B + '/api/auth/signup', { method: 'POST', headers: H, body: JSON.stringify({ name: 'Kid Player', email: `kp-${Date.now()}@example.com`, password: 'Passw0rd1x-strong', acceptTerms: true }) });
const cookies = su.headers.getSetCookie().map((c) => { const [nv] = c.split(';'); const i = nv.indexOf('='); return { name: nv.slice(0, i), value: nv.slice(i + 1), url: B }; });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.addCookies(cookies);
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
const ok = (c, m) => console.log(c ? '  ok  ' : '  FAIL', m);

// Launch Lab: throw, capture mid-flight, then the result.
await p.goto(B + '/kids/launch?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(7000);
ok(await p.locator('canvas').count() === 1, 'Launch Lab shows a 3D canvas');
await p.getByRole('button', { name: 'Launch!' }).click(); await p.waitForTimeout(1400);
await p.screenshot({ path: '/tmp/kids3d-launch-fly.jpg', quality: 72 });
await p.waitForTimeout(9000);
ok(/landed|basket/.test(await p.locator('body').innerText()), 'the throw finishes and Zuva says where it landed');
await p.screenshot({ path: '/tmp/kids3d-launch-after.jpg', quality: 72 });

// Robo Maze level 1: four Forward blocks, Run, win.
await p.goto(B + '/kids/maze?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(6000);
for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Forward' }).first().click();
await p.getByRole('button', { name: /Run!/ }).click(); await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/kids3d-maze-run.jpg', quality: 72 });
await p.waitForTimeout(5000);
ok(/Level 1 complete/.test(await p.locator('body').innerText()), 'the robot reaches the mango in 3D and the level is won');
await p.screenshot({ path: '/tmp/kids3d-maze-won.jpg', quality: 72 });

// Bridge Builder level 1 (gap 4): road along the bottom, a top chord and diagonals (a Pratt truss).
await p.goto(B + '/kids/bridge?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(6000);
const joint = (x, y) => p.locator('.joint-list button', { hasText: new RegExp(`^Joint at ${x} metres, height ${y}(,|$)`) }).first();
const beam = async (a, c) => { await joint(...a).focus(); await p.keyboard.press('Enter'); await joint(...c).focus(); await p.keyboard.press('Enter'); };
for (let x = 0; x < 4; x++) await beam([x, 0], [x + 1, 0]);           // road
for (let x = 1; x < 3; x++) await beam([x, 1], [x + 1, 1]);           // top chord
await beam([0, 0], [1, 1]); await beam([4, 0], [3, 1]);               // end posts
for (let x = 1; x <= 3; x++) await beam([x, 0], [x, 1]);              // verticals
await beam([1, 1], [2, 0]); await beam([3, 1], [2, 0]);               // diagonals
await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/kids3d-bridge-built.jpg', quality: 72 });
await p.getByRole('button', { name: 'Test with truck' }).click(); await p.waitForTimeout(1300);
await p.screenshot({ path: '/tmp/kids3d-bridge-truck.jpg', quality: 72 });
await p.waitForTimeout(3500);
const txt = await p.locator('body').innerText();
ok(/truck made it/.test(txt), `the bridge holds and the truck crosses (${txt.match(/(The truck made it[^.]*|Creak[^.]*|The road must[^.]*)/)?.[0] ?? 'no message'})`);

// A tap on the 3D canvas picks a joint: click a fixed bank joint's screen position.
await p.goto(B + '/kids/bridge?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(6000);
const box = await p.locator('canvas').boundingBox();
let picked = false;
for (let gx = 0.1; gx <= 0.9 && !picked; gx += 0.04) for (let gy = 0.3; gy <= 0.8 && !picked; gy += 0.04) {
  await p.mouse.click(box.x + box.width * gx, box.y + box.height * gy);
  picked = (await p.locator('.joint-list button[aria-pressed="true"]').count()) > 0;
}
ok(picked, 'tapping the 3D view selects a joint');
console.log([...new Set(errs)].join('\n') || 'no page errors'); await b.close();
