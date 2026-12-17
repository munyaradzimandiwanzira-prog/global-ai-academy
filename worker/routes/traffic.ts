/**
 * First-party page counts for the admin traffic dashboard, and learner activity.
 *
 * Two kinds of record, both first-party only (no third-party trackers, nothing sold or used for ads):
 * - Anonymous counts for everyone: no IP addresses, user ids or cookies. The browser sends a random
 *   id that lives only for its tab session; we store it hashed with the day, so the same visitor
 *   can't be followed from one day to the next.
 * - Learner activity for signed-in users (told about at sign-up and in the privacy policy): which
 *   pages they use and for how long, per day, so we can see what helps and where learners get stuck.
 *   Deleted with the account, included in the data export, kept about 13 months.
 * Bots and previews are ignored; browsers that send Global Privacy Control or Do Not Track send nothing.
 */
import { createRouter, body, clientKey } from '../app';
import { trafficSchema, wallSchema } from '@shared/schemas';
import { todayUtc } from '../lib/db';
import { sha256Hex } from '../lib/crypto';
import { hit } from '../lib/ratelimit';

const traffic = createRouter();

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|pingdom|uptime/i;

/** Groups pages that differ only by an id, so "/classes/abc" and "/classes/xyz" count together. */
export function normalizePath(p: string): string | null {
  const path = p.split(/[?#]/)[0]!.slice(0, 200);
  if (!path.startsWith('/') || path.startsWith('/api') || path.startsWith('//')) return null;
  return path
    .replace(/^\/(classes|assignments|admin\/users|teach\/students|teach\/plans|certificates|capstones|projects|p)\/[^/]+/, '/$1/:id')
    .replace(/^\/(join|verify|reset)\/[^/]+/, '/$1/:code')
    .replace(/\/+$/, '') || '/';
}

export function sourceOf(referrer: string, host: string): string {
  if (!referrer) return 'direct';
  try {
    const h = new URL(referrer).hostname.replace(/^www\./, '').replace(/^(l|m|lm)\.facebook\.com$/, 'facebook.com');
    if (!h || h === host.replace(/^www\./, '')) return 'internal';
    return h.slice(0, 60);
  } catch {
    return 'direct';
  }
}

export function deviceOf(ua: string): string {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return 'mobile';
  return 'desktop';
}

traffic.post('/', async (c) => {
  const ua = c.req.header('user-agent') ?? '';
  if (!ua || BOT.test(ua)) return c.body(null, 204);
  await hit(c.env.DB, `traffic:${clientKey(c)}`, 600, 3600, 'slow down');
  const input = await body(c, trafficSchema);
  const day = todayUtc();
  const db = c.env.DB;
  const user = c.get('user');
  // Time on the previous page, for signed-in learners only.
  const prev = input.dp ? normalizePath(input.dp) : null;
  const timeOnPrev = user && prev && input.d
    ? [db.prepare('INSERT INTO learner_page_activity (user_id, day, path, views, ms) VALUES (?, ?, ?, 0, ?) ON CONFLICT(user_id, day, path) DO UPDATE SET ms = ms + excluded.ms').bind(user.id, day, prev, input.d)]
    : [];
  if (input.x) {
    if (timeOnPrev.length) await db.batch(timeOnPrev);
    return c.body(null, 204);
  }
  const path = normalizePath(input.p);
  if (!path) {
    if (timeOnPrev.length) await db.batch(timeOnPrev);
    return c.body(null, 204);
  }
  const vid = (await sha256Hex(`${day}:${input.v}`)).slice(0, 20);
  const country = String((c.req.raw as Request & { cf?: { country?: string } }).cf?.country ?? 'XX').slice(0, 2).toUpperCase();
  const source = sourceOf(input.r, new URL(c.req.url).hostname);
  const dims: [string, string][] = [['country', country], ['device', deviceOf(ua)], ['auth', user ? 'signed-in' : 'guest']];
  if (source !== 'internal') dims.push(['source', source]);
  await db.batch([
    ...timeOnPrev,
    ...(user ? [db.prepare('INSERT INTO learner_page_activity (user_id, day, path, views, ms) VALUES (?, ?, ?, 1, 0) ON CONFLICT(user_id, day, path) DO UPDATE SET views = views + 1').bind(user.id, day, path)] : []),
    db.prepare('INSERT INTO traffic_daily (day, path, views) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET views = views + 1').bind(day, path),
    db.prepare('INSERT OR IGNORE INTO traffic_visitors (day, vid) VALUES (?, ?)').bind(day, vid),
    ...dims.map(([dim, value]) => db.prepare('INSERT INTO traffic_dims (day, dim, value, views) VALUES (?, ?, ?, 1) ON CONFLICT(day, dim, value) DO UPDATE SET views = views + 1').bind(day, dim, value)),
  ]);
  return c.body(null, 204);
});

/** The sign-up wall was shown on a page (the browser sends this once per page per tab session). */
traffic.post('/wall', async (c) => {
  const ua = c.req.header('user-agent') ?? '';
  if (!ua || BOT.test(ua) || c.get('user')) return c.body(null, 204);
  await hit(c.env.DB, `traffic:${clientKey(c)}`, 600, 3600, 'slow down');
  const input = await body(c, wallSchema);
  const path = normalizePath(input.p);
  if (path) await c.env.DB.prepare('INSERT INTO signup_wall (day, path, shown) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET shown = shown + 1').bind(todayUtc(), path).run();
  return c.body(null, 204);
});

/** Counts an account created from the sign-up wall on `from` (called by sign-up). */
export async function recordWallSignup(db: D1Database, from: string | undefined) {
  const path = from ? normalizePath(from) : null;
  if (!path) return;
  await db.prepare('INSERT INTO signup_wall (day, path, signups) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET signups = signups + 1').bind(todayUtc(), path).run();
}

export default traffic;
