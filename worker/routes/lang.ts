/**
 * Chinese ⇄ English courses (Mandarin for English speakers, English for Chinese speakers).
 *
 *   GET  /course                 units and lessons, both directions (public)
 *   GET  /me?course=             settings, finished lessons, XP, today's XP, streak, reviews due
 *   PUT  /settings               adult or kid mode, daily goal, pinyin on or off
 *   POST /complete               a finished lesson or practice: results per item → XP, progress, review boxes
 *   GET  /review?course=         items due for review (for a practice session)
 *   POST /hear                   a recording of the learner saying a sentence → was it right?
 *
 * The browser builds exercises from the shared course data; the server only trusts item ids it knows,
 * computes XP itself, and checks Plus for locked units.
 */
import { z } from 'zod';
import { createRouter, body, requireUser, clientKey } from '../app';
import { badRequest, upgradeRequired } from '../lib/errors';
import { hit } from '../lib/ratelimit';
import { nowIso } from '../lib/db';
import { transcribe } from '../lib/openai';
import { hasPro } from './esl';
import { UNITS, LANG_FREE_UNITS, langLessonOpen, lessonById, zhText } from '@shared/lang/zh-en';
import { DAILY_GOALS, isLangItem, lessonItems, lessonXp, nextReview, spokenEnMatch, spokenZhMatch, streakOf } from '@shared/lang/engine';

const lang = createRouter();
const course = z.enum(['zh-for-en', 'en-for-zh']);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The learner's local date, if it is within a day of the server's; otherwise the UTC date. */
function learnerDay(claimed: string | undefined, now = Date.now()): string {
  const utc = new Date(now).toISOString().slice(0, 10);
  if (!claimed) return utc;
  const diff = Math.abs(Date.parse(`${claimed}T12:00:00Z`) - Date.parse(`${utc}T12:00:00Z`));
  return diff <= 86_400_000 ? claimed : utc;
}

lang.get('/course', (c) => {
  c.header('cache-control', 'public, max-age=300');
  return c.json({
    freeUnits: LANG_FREE_UNITS,
    units: UNITS.map((u) => ({ n: u.n, title: u.title, pic: u.pic, hsk: u.hsk, cefr: u.cefr, talk: u.talk, lessons: u.lessons.map((l) => ({ id: l.id, n: l.n, title: l.title, words: l.words.length, sentences: l.sentences.length })) })),
  });
});

async function summary(db: D1Database, userId: string, courseId: string, today: string) {
  const [settings, progress, days, due] = await Promise.all([
    db.prepare('SELECT mode, daily_goal, pinyin FROM lang_settings WHERE user_id = ?').bind(userId).first<{ mode: 'adult' | 'kid'; daily_goal: number; pinyin: number }>(),
    db.prepare('SELECT lesson_id, best, times, completed_at FROM lang_progress WHERE user_id = ? AND course = ?').bind(userId, courseId).all<{ lesson_id: string; best: number; times: number; completed_at: string }>(),
    db.prepare('SELECT day, xp FROM lang_days WHERE user_id = ? ORDER BY day DESC LIMIT 400').bind(userId).all<{ day: string; xp: number }>(),
    db.prepare('SELECT COUNT(*) AS n FROM lang_review WHERE user_id = ? AND course = ? AND due_at <= ?').bind(userId, courseId, nowIso()).first<{ n: number }>(),
  ]);
  const xpDays = days.results.filter((d) => d.xp > 0);
  return {
    settings: { mode: settings?.mode ?? 'adult', dailyGoal: settings?.daily_goal ?? 20, pinyin: settings ? !!settings.pinyin : true },
    configured: !!settings,
    done: progress.results.map((p) => ({ lessonId: p.lesson_id, best: p.best, times: p.times, at: p.completed_at })),
    totalXp: days.results.reduce((s, d) => s + d.xp, 0),
    todayXp: days.results.find((d) => d.day === today)?.xp ?? 0,
    streak: streakOf(xpDays.map((d) => d.day), today),
    week: xpDays.slice(0, 7).map((d) => ({ day: d.day, xp: d.xp })),
    reviewDue: due?.n ?? 0,
  };
}

lang.get('/me', async (c) => {
  const user = requireUser(c);
  const courseId = course.parse(c.req.query('course'));
  const today = learnerDay(c.req.query('day'));
  return c.json({ ...(await summary(c.env.DB, user.id, courseId, today)), pro: hasPro(user) });
});

lang.put('/settings', async (c) => {
  const user = requireUser(c);
  const s = await body(c, z.object({ mode: z.enum(['adult', 'kid']), dailyGoal: z.number().int().refine((n) => (DAILY_GOALS as readonly number[]).includes(n)), pinyin: z.boolean() }));
  await c.env.DB.prepare(`INSERT INTO lang_settings (user_id, mode, daily_goal, pinyin, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET mode = excluded.mode, daily_goal = excluded.daily_goal, pinyin = excluded.pinyin, updated_at = excluded.updated_at`)
    .bind(user.id, s.mode, s.dailyGoal, s.pinyin ? 1 : 0, nowIso()).run();
  return c.json({ ok: true });
});

const completeSchema = z.object({
  course,
  kind: z.enum(['lesson', 'practice']),
  lessonId: z.string().regex(/^u\d{1,2}l\d$/).optional(),
  day: day.optional(),
  /** First-try result for each item practised. */
  results: z.array(z.object({ item: z.string().max(40), correct: z.boolean() })).min(1).max(60),
});

lang.post('/complete', async (c) => {
  const user = requireUser(c);
  const s = await body(c, completeSchema);
  await hit(c.env.DB, `lang:complete:${user.id}`, 120, 3600, 'That’s a lot of lessons in an hour! Take a short break.');
  const db = c.env.DB;
  const now = Date.now();
  const today = learnerDay(s.day, now);

  if (s.kind === 'lesson') {
    if (!s.lessonId || !lessonById(s.lessonId)) throw badRequest('Unknown lesson.');
    if (!langLessonOpen(s.lessonId, hasPro(user))) throw upgradeRequired('Units 3 to 10 are part of Plus.');
  }
  // Only items this course knows; for a lesson, only that lesson's items (anything else is ignored).
  const allowed = s.kind === 'lesson' ? new Set(lessonItems(s.lessonId!, s.course)) : null;
  const byItem = new Map<string, boolean>();
  for (const r of s.results) {
    if (!isLangItem(r.item) || (allowed && !allowed.has(r.item))) continue;
    byItem.set(r.item, (byItem.get(r.item) ?? true) && r.correct);   // any miss counts as a miss
  }
  if (!byItem.size) throw badRequest('Nothing to record.');
  const correct = [...byItem.values()].filter(Boolean).length;
  const total = byItem.size;
  const xp = lessonXp(s.kind, correct, total);
  const score = Math.round((correct / total) * 100);

  const existing = await db.prepare(`SELECT item, box FROM lang_review WHERE user_id = ? AND course = ? AND item IN (${[...byItem.keys()].map(() => '?').join(',')})`)
    .bind(user.id, s.course, ...byItem.keys()).all<{ item: string; box: number }>();
  const boxes = new Map(existing.results.map((r) => [r.item, r.box]));
  const stmts: D1PreparedStatement[] = [];
  for (const [item, ok] of byItem) {
    // A brand-new item starts in box 1 and comes back tomorrow, even if it was right first time.
    const next = boxes.has(item) ? nextReview(boxes.get(item)!, ok, now) : ok ? nextReview(0, true, now) : nextReview(1, false, now);
    stmts.push(db.prepare(`INSERT INTO lang_review (user_id, course, item, box, due_at, right_count, wrong_count) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, course, item) DO UPDATE SET box = excluded.box, due_at = excluded.due_at,
        right_count = right_count + excluded.right_count, wrong_count = wrong_count + excluded.wrong_count`)
      .bind(user.id, s.course, item, next.box, next.due, ok ? 1 : 0, ok ? 0 : 1));
  }
  if (s.kind === 'lesson') {
    stmts.push(db.prepare(`INSERT INTO lang_progress (user_id, course, lesson_id, best, times, completed_at) VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT(user_id, course, lesson_id) DO UPDATE SET best = MAX(best, excluded.best), times = times + 1, completed_at = excluded.completed_at`)
      .bind(user.id, s.course, s.lessonId!, score, nowIso()));
  }
  stmts.push(db.prepare('INSERT INTO lang_days (user_id, day, xp) VALUES (?, ?, ?) ON CONFLICT(user_id, day) DO UPDATE SET xp = xp + excluded.xp').bind(user.id, today, xp));
  await db.batch(stmts);

  const after = await summary(db, user.id, s.course, today);
  return c.json({ xp, score, correct, total, totalXp: after.totalXp, todayXp: after.todayXp, streak: after.streak, goal: after.settings.dailyGoal, goalMet: after.todayXp >= after.settings.dailyGoal });
});

lang.get('/review', async (c) => {
  const user = requireUser(c);
  const courseId = course.parse(c.req.query('course'));
  const limit = Math.min(20, Math.max(4, Number(c.req.query('limit')) || 12));
  const db = c.env.DB;
  const due = await db.prepare('SELECT item FROM lang_review WHERE user_id = ? AND course = ? AND due_at <= ? ORDER BY box ASC, due_at ASC LIMIT ?').bind(user.id, courseId, nowIso(), limit).all<{ item: string }>();
  let items = due.results.map((r) => r.item);
  // Nothing due? Practise the items missed most often instead, so "Practice" always has something.
  if (items.length < 4) {
    const weak = await db.prepare('SELECT item FROM lang_review WHERE user_id = ? AND course = ? ORDER BY wrong_count DESC, box ASC, due_at ASC LIMIT ?').bind(user.id, courseId, limit).all<{ item: string }>();
    items = [...new Set([...items, ...weak.results.map((r) => r.item)])].slice(0, limit);
  }
  return c.json({ items: items.filter(isLangItem), due: due.results.length });
});

const AUDIO = /^audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|m4a|x-m4a|aac)(;.*)?$/;

lang.post('/hear', async (c) => {
  const user = c.get('user');
  await hit(c.env.DB, `lang:hear:${user?.id ?? clientKey(c)}`, user ? 300 : 40, 3600, 'Lots of talking! Have a short rest, or skip this one.');
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('audio');
  const target = String(form?.get('target') ?? '').trim().slice(0, 200);
  const language = form?.get('lang') === 'zh' ? 'zh' : 'en';
  const mode = form?.get('mode') === 'kid' ? 'kid' : 'adult';
  if (!(file instanceof File)) throw badRequest('Send the recording as "audio".');
  if (!target) throw badRequest('What should the learner say?');
  if (file.size > 1_500_000) throw badRequest('That recording is too long.');
  if (file.size < 600) throw badRequest('I didn’t hear anything. Hold the button and speak.');
  if (!AUDIO.test(file.type)) throw badRequest('Unsupported audio format.');
  const ext = file.type.includes('mp4') || file.type.includes('m4a') ? 'm4a' : file.type.includes('ogg') ? 'ogg' : file.type.includes('wav') ? 'wav' : file.type.includes('mpeg') || file.type.includes('mp3') ? 'mp3' : 'webm';
  // A hint about the language and script, never the answer itself.
  const prompt = language === 'zh' ? '以下是一位学习者说的普通话，请用简体中文写出来。' : 'An English learner speaking slowly and clearly.';
  const heard = (await transcribe(c.env, file, `speech.${ext}`, prompt)).slice(0, 200);
  const m = language === 'zh' ? spokenZhMatch(target, heard, mode) : spokenEnMatch(target, heard, mode);
  return c.json({ heard, ...m });
});

export default lang;
export { learnerDay, zhText };
