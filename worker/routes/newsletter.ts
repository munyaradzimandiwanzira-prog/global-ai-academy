/**
 * Newsletter sign-up with double opt-in, which CASL (Canada), GDPR and the CDPA all favour:
 * 1. POST /api/newsletter stores the address as pending and emails a confirmation link.
 *    The answer is the same whether or not the address was already on the list.
 * 2. The link opens /newsletter/confirm, where the person presses a button (POST /confirm).
 *    A button, not the link itself, so email scanners that open links can't confirm for them.
 * 3. Confirmed addresses go to the Brevo list BREVO_NEWSLETTER_LIST_ID. Until that is set,
 *    they wait here and are added the next time anyone confirms after it is set.
 */
import { createRouter, body, clientKey } from '../app';
import { newsletterConfirmSchema, newsletterSchema } from '@shared/schemas';
import { hit } from '../lib/ratelimit';
import { assertHuman } from '../lib/turnstile';
import { randomToken, sha256Hex } from '../lib/crypto';
import { actionEmail, emailConfigured, sendEmail } from '../lib/email';
import { appBase, isLocalRequest } from '../lib/urls';
import { badRequest } from '../lib/errors';

const newsletter = createRouter();
const RESEND_AFTER_MS = 10 * 60_000;

newsletter.post('/', async (c) => {
  await hit(c.env.DB, `newsletter:${clientKey(c)}`, 5, 3600, 'Too many sign-ups from here. Please try again later.');
  const input = await body(c, newsletterSchema);
  await assertHuman(c, input.turnstileToken, 'newsletter');
  await hit(c.env.DB, `newsletter:email:${input.email}`, 3, 86_400, 'We have already sent a confirmation to that address. Please check your inbox.');
  const db = c.env.DB;
  const now = new Date().toISOString();
  const row = await db.prepare('SELECT status, requested_at FROM newsletter_subscribers WHERE email = ?').bind(input.email).first<{ status: string; requested_at: string }>();

  // Already confirmed, or a link was sent minutes ago: answer the same way, send nothing.
  if (row?.status === 'confirmed' || (row && Date.now() - Date.parse(row.requested_at) < RESEND_AFTER_MS)) return c.json({ ok: true });

  const token = randomToken(24);
  await db.prepare(
    `INSERT INTO newsletter_subscribers (email, status, token_hash, source, requested_at) VALUES (?, 'pending', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET token_hash = excluded.token_hash, source = excluded.source, requested_at = excluded.requested_at`,
  ).bind(input.email, await sha256Hex(token), input.source.slice(0, 200), now).run();

  const url = `${appBase(c.req.url, c.env.APP_URL)}/newsletter/confirm?token=${token}`;
  const { html, text } = actionEmail({
    appName: c.env.APP_NAME,
    name: 'there',
    heading: 'Confirm your newsletter sign-up',
    intro: 'Someone, hopefully you, asked to get news from Global AI Academy: new courses, free events and learning tips, about twice a month.\nPress the button to confirm. You can unsubscribe from any email with one click.',
    cta: 'Yes, sign me up',
    url,
    outro: 'If this wasn’t you, ignore this email and you won’t hear from us.',
  });
  const sent = await sendEmail(c.env, { to: input.email, subject: 'Confirm your Global AI Academy newsletter sign-up', html, text });
  // Local development without email: hand the link back so the flow can be tested.
  return c.json({ ok: true, ...(!sent && !emailConfigured(c.env) && isLocalRequest(c.req.url) ? { devUrl: url } : {}) });
});

newsletter.post('/confirm', async (c) => {
  await hit(c.env.DB, `newsletter:confirm:${clientKey(c)}`, 20, 3600, 'Too many tries. Please try again later.');
  const { token } = await body(c, newsletterConfirmSchema);
  const db = c.env.DB;
  const row = await db.prepare("SELECT email FROM newsletter_subscribers WHERE token_hash = ? AND status = 'pending'").bind(await sha256Hex(token)).first<{ email: string }>();
  if (!row) throw badRequest('This link has already been used or is no longer valid. Sign up again from the home page if you need a new one.');
  await db.prepare("UPDATE newsletter_subscribers SET status = 'confirmed', token_hash = NULL, confirmed_at = ? WHERE email = ?").bind(new Date().toISOString(), row.email).run();
  c.executionCtx.waitUntil(syncToBrevo(c.env).catch((e) => console.error('[newsletter:sync]', e)));
  return c.json({ ok: true });
});

/** Adds confirmed, not yet synced addresses to the Brevo list (a few at a time). */
export async function syncToBrevo(env: Env, limit = 25) {
  const listId = Number(env.BREVO_NEWSLETTER_LIST_ID);
  if (!env.BREVO_API_KEY || !Number.isInteger(listId) || listId <= 0) return 0;
  const rows = await env.DB.prepare("SELECT email FROM newsletter_subscribers WHERE status = 'confirmed' AND synced = 0 LIMIT ?").bind(limit).all<{ email: string }>();
  let done = 0;
  for (const { email } of rows.results) {
    const res = await fetch(`${env.BREVO_API_BASE || 'https://api.brevo.com'}/v3/contacts`, {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ email, listIds: [listId], updateEnabled: true }),
    });
    if (res.ok || res.status === 204) {
      await env.DB.prepare('UPDATE newsletter_subscribers SET synced = 1 WHERE email = ?').bind(email).run();
      done++;
    } else {
      console.error('[newsletter:sync] Brevo', res.status, (await res.text()).slice(0, 200));
      break;
    }
  }
  return done;
}

export default newsletter;
