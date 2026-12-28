import { chromium } from 'playwright';
const B = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
if (!/127\.0\.0\.1|localhost/.test(B)) throw new Error('Local only.');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const H = { 'content-type': 'application/json', origin: B, 'user-agent': 'Mozilla/5.0 (e2e)' };
const su = await fetch(B + '/api/auth/signup', { method: 'POST', headers: H, body: JSON.stringify({ name: 'Kid Modes', email: `km-${Date.now()}@example.com`, password: 'Passw0rd1x-strong', acceptTerms: true }) });
const cookies = su.headers.getSetCookie().map((c) => { const [nv] = c.split(';'); const i = nv.indexOf('='); return { name: nv.slice(0, i), value: nv.slice(i + 1), url: B }; });
const ok = (c, m) => console.log(c ? '  ok  ' : '  FAIL', m);
const errs = [];
const page = async (opts = {}) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }); await ctx.addCookies(cookies); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };

// Simple mode: the original SVG games, and no 3D code downloaded.
let p = await page();
const loaded = []; p.on('request', (r) => loaded.push(r.url()));
await p.goto(B + '/kids/launch?view=2d', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
ok(await p.locator('canvas').count() === 0 && await p.locator('svg[role="img"]').count() >= 1, 'Simple view shows the 2D game');
ok(!loaded.some((u) => /models-|LaunchLab3D|Stage3D/.test(u)), 'Simple view does not download the 3D code');

// The switch: Simple -> 3D -> Simple, remembered.
p = await page();
await p.goto(B + '/kids/maze', { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
const start3d = await p.locator('canvas').count();
await p.getByRole('button', { name: 'Simple' }).first().click(); await p.waitForTimeout(800);
ok(await p.locator('canvas').count() === 0, `switching to Simple removes the 3D view (started with ${start3d ? '3D' : '2D'} on this test machine)`);
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
ok(await p.locator('canvas').count() === 0 && await p.getByRole('button', { name: 'Simple' }).first().getAttribute('aria-pressed') === 'true', 'the choice is remembered after a reload');

// Phone: the 3D entrance and a game.
p = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await p.goto(B + '/kids?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(8000);
await p.screenshot({ path: '/tmp/kids3d-phone-home.jpg', quality: 72 });
await p.goto(B + '/kids/bridge?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(7000);
await p.screenshot({ path: '/tmp/kids3d-phone-bridge.jpg', quality: 72 });

// Reduced motion: no tall scroll section, the camera stays still.
p = await page({ reducedMotion: 'reduce' });
await p.goto(B + '/kids?view=3d', { waitUntil: 'networkidle' }); await p.waitForTimeout(6000);
const h = await p.locator('section[aria-label="Kids Zone"]').evaluate((el) => el.getBoundingClientRect().height);
ok(h < 900, `with reduced motion the 3D entrance is a normal-height section (${Math.round(h)}px), not a scroll animation`);
console.log(errs.length ? 'page errors: ' + [...new Set(errs)].join(' | ') : 'no page errors'); await b.close();
