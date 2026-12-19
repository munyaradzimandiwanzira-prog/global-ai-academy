/**
 * End-to-end: the Chinese ⇄ English courses in a real browser against the local Worker.
 * Plays a whole lesson in each direction, answering every exercise correctly (the lesson is rebuilt here
 * with the same seed the page uses), then checks XP, streak, progress, review and the Zuva role-play.
 *
 *   npm run build && bash scripts/dev-mock.sh      (in another terminal)
 *   npx tsx tests/e2e-lang.ts
 */
import { execSync } from 'node:child_process';

// Playwright is not a project dependency: use the global install, like the other browser checks.
const playwrightPath = process.env.PLAYWRIGHT ?? `${execSync('npm root -g').toString().trim()}/playwright/index.mjs`;
const { chromium } = await import(playwrightPath);
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Playwright's types are not installed in the project
type Page = any;
import { buildLesson, seedOf, type Exercise } from '../shared/lang/engine';
import type { LangCourseId } from '../shared/lang/zh-en';

const base = process.env.BASE ?? 'http://127.0.0.1:8787';
let failures = 0;
const ok = (cond: unknown, what: string) => { console.log(`${cond ? '✓' : '✗'} ${what}`); if (!cond) failures++; };

async function playLesson(page: Page, course: LangCourseId, lessonId: string) {
  const exercises = buildLesson(lessonId, course, { mode: 'adult', seed: seedOf(`${course}:${lessonId}:0`) });
  await page.goto(`${base}/languages/${course}/lesson/${lessonId}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: course === 'zh-for-en' ? 'Start lesson' : '开始学习' }).click();
  const cont = course === 'zh-for-en' ? 'Continue' : '继续';
  const check = course === 'zh-for-en' ? 'Check' : '检查';
  for (const ex of exercises) await answer(page, ex, cont, check);
  await page.getByText(course === 'zh-for-en' ? 'Lesson complete!' : '完成了！').waitFor({ timeout: 10_000 });
}

async function answer(page: Page, ex: Exercise, cont: string, check: string) {
  const main = page.locator('.max-w-2xl.flex-1');
  const clickCont = async () => { await page.getByRole('button', { name: cont, exact: true }).last().click(); };
  switch (ex.kind) {
    case 'intro':
      await clickCont();
      return;
    case 'pick':
    case 'tone':
      await main.getByRole('radio').nth(ex.answer).click();
      await page.getByRole('button', { name: check }).click();
      await clickCont();
      return;
    case 'pairs':
      for (let i = 0; i < ex.items.length; i++) {
        const cols = main.locator('.grid.grid-cols-2 > div');
        await cols.nth(0).getByRole('button').nth(i).click();
        await cols.nth(1).getByRole('button').nth(ex.rightItems.indexOf(ex.items[i]!)).click();
      }
      return;
    case 'build': {
      const used = new Set<number>();
      for (const word of ex.answers[0]!) {
        const i = ex.tiles.findIndex((t, j) => !used.has(j) && t.text.toLowerCase() === word.toLowerCase());
        used.add(i);
        // Tiles in the bank keep their positions (chosen ones leave an invisible gap), so click by position.
        await main.getByLabel('Word bank').locator(':scope > *').nth(i).click();
      }
      await page.getByRole('button', { name: check }).click();
      await clickCont();
      return;
    }
    case 'type':
      await main.getByRole('textbox').fill(ex.answers[0]!);
      await page.getByRole('button', { name: check }).click();
      await clickCont();
      return;
    case 'speak':
      await main.getByRole('button', { name: /Can't listen|不方便/ }).click();
      return;
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const email = `lang-${Date.now()}@example.com`;
const r = await ctx.request.post(`${base}/api/auth/signup`, { headers: { origin: base, 'user-agent': 'Mozilla/5.0 (e2e)' }, data: { name: 'Lang Tester', email, password: 'Passw0rd1x', acceptTerms: true } });
ok(r.status() === 200 || r.status() === 201, 'signed up');
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));

// Hub and course page, first visit asks who is learning.
await page.goto(`${base}/languages`, { waitUntil: 'networkidle' });
ok(await page.getByRole('heading', { name: 'Chinese ⇄ English with Zuva' }).isVisible(), 'languages hub shows both courses');
await page.getByRole('link', { name: /Learn Mandarin Chinese/ }).click();
await page.getByRole('dialog').getByRole('button', { name: 'Me (teen or adult)' }).click();
await page.getByRole('dialog').waitFor({ state: 'detached' });
ok(true, 'chose grown-up mode');
const me0 = await (await ctx.request.get(`${base}/api/lang/me?course=zh-for-en`)).json();
ok(me0.configured === true && me0.settings.mode === 'adult' && me0.streak === 0, 'settings saved; streak starts at 0');
ok(await page.locator('[aria-current="step"]').first().textContent().then((t: string | null) => /Greetings/.test(t ?? '')), 'first lesson is up next');
ok(await page.getByText('Plus').first().isVisible(), 'locked units show Plus');

// A whole Mandarin lesson, every answer right.
await playLesson(page, 'zh-for-en', 'u1l1');
ok(await page.getByText('+15', { exact: true }).waitFor({ timeout: 10_000 }).then(() => true, () => false), 'perfect lesson shows +15 XP');
const me1 = await (await ctx.request.get(`${base}/api/lang/me?course=zh-for-en`)).json();
ok(me1.totalXp === 15 && me1.streak === 1 && me1.done.some((d: { lessonId: string; best: number }) => d.lessonId === 'u1l1' && d.best === 100), 'XP, streak and 100% progress saved');

// A whole English lesson for Chinese speakers; XP and streak are shared.
await playLesson(page, 'en-for-zh', 'u2l3');
const me2 = await (await ctx.request.get(`${base}/api/lang/me?course=en-for-zh`)).json();
ok(me2.totalXp === 30 && me2.streak === 1 && me2.done.length === 1, 'English course progress is separate; XP shared');

// Review: nothing is due today after perfect lessons, so practice falls back to recent items.
const rev = await (await ctx.request.get(`${base}/api/lang/review?course=zh-for-en`)).json();
ok(rev.due === 0 && rev.items.length >= 4, 'practice has items even when nothing is due');

// The server refuses a locked unit and unknown items.
const locked = await ctx.request.post(`${base}/api/lang/complete`, { headers: { origin: base }, data: { course: 'zh-for-en', kind: 'lesson', lessonId: 'u5l1', results: [{ item: 'w:吃', correct: true }] } });
ok(locked.status() === 402, 'unit 5 needs Plus');
const bogus = await ctx.request.post(`${base}/api/lang/complete`, { headers: { origin: base }, data: { course: 'zh-for-en', kind: 'practice', results: [{ item: 'w:notaword', correct: true }] } });
ok(bogus.status() === 400, 'unknown items are rejected');

// Practice page plays.
await page.goto(`${base}/languages/zh-for-en/practice`, { waitUntil: 'networkidle' });
ok(await page.getByRole('progressbar').first().isVisible(), 'practice session opens');

// Zuva role-play.
await page.goto(`${base}/languages/zh-for-en/talk/1`, { waitUntil: 'networkidle' });
ok(await page.getByRole('heading', { name: 'Talk with Zuva' }).isVisible(), 'talk page shows the scene and goals');
const input = page.getByRole('textbox').first();
await input.fill('你好！');
await input.press('Enter');
// The local OpenAI mock answers every chat with a fixed greeting.
ok(await page.getByText(/Mhoro!/).waitFor({ timeout: 15_000 }).then(() => true, () => false), 'Zuva replies in the role-play');

ok(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
