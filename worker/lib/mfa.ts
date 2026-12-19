/**
 * Two-step login (TOTP + one-use recovery codes).
 *
 * Policy:
 *  - Any account may switch it on in Settings.
 *  - Admin accounts must. Until an admin enrols, their session carries learner permissions only
 *    (see sessionMiddleware), so a phished admin password cannot reach the admin tools.
 *  - With it on, a correct password yields a 10-minute challenge ticket, not a session. The session
 *    is only created once a valid code arrives (5 tries per ticket, 10 per account per 15 min).
 *  - Admins also get a one-time code by email at each sign-in (either code works). The email code
 *    belongs to that one ticket, is stored only as a hash, dies with the ticket, and the email doubles
 *    as a "someone just used your password" alert.
 */
import type { Ctx } from '../app';
import { randomCode, sha256Hex, randomToken, timingSafeEqual } from './crypto';
import { nowIso, type UserRow } from './db';
import { secretboxConfigured, unseal } from './secretbox';
import { verifyTotp } from './totp';
import { hit } from './ratelimit';
import { sendEmail, signInCodeEmail } from './email';

export const MFA_CHALLENGE_MINUTES = 10;
export const MFA_CHALLENGE_ATTEMPTS = 5;
export const RECOVERY_CODE_COUNT = 10;

/** Two-step login can only be offered once the encryption key exists. */
export const mfaAvailable = (env: Env) => secretboxConfigured(env);

/** True for an admin who still has to enrol (only enforced once MFA is available). */
export const mfaSetupRequired = (env: Env, u: Pick<UserRow, 'role' | 'mfa_enabled_at'>) =>
  mfaAvailable(env) && u.role === 'admin' && !u.mfa_enabled_at;

/** "ABCD-EF23" style: 40 bits each, no look-alike characters, easy to type from paper. */
export function newRecoveryCodes(n = RECOVERY_CODE_COUNT): string[] {
  return Array.from({ length: n }, () => {
    const raw = randomCode(8);
    return `${raw.slice(0, 4)}-${raw.slice(4)}`;
  });
}

export const normaliseRecoveryCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function storeRecoveryCodes(db: D1Database, userId: string, codes: string[]) {
  const hashes = await Promise.all(codes.map((c) => sha256Hex(`${userId}:${normaliseRecoveryCode(c)}`)));
  await db.batch([
    db.prepare('DELETE FROM mfa_recovery_codes WHERE user_id = ?').bind(userId),
    ...hashes.map((h) => db.prepare('INSERT INTO mfa_recovery_codes (user_id, code_hash) VALUES (?, ?)').bind(userId, h)),
  ]);
}

export async function recoveryCodesLeft(db: D1Database, userId: string): Promise<number> {
  const r = await db.prepare('SELECT COUNT(*) AS n FROM mfa_recovery_codes WHERE user_id = ? AND used_at IS NULL').bind(userId).first<{ n: number }>();
  return r?.n ?? 0;
}

/**
 * Verifies a 6-digit app code (with replay protection) or a recovery code (burned on use).
 * Returns how the user proved themselves, or null.
 */
export async function verifySecondFactor(env: Env, user: UserRow, code: string): Promise<'totp' | 'recovery' | null> {
  const trimmed = code.trim();
  if (/^\d{3}\s?\d{3}$/.test(trimmed)) {
    if (!user.mfa_secret) return null;
    const secret = await unseal(env, user.mfa_secret, user.id);
    const step = await verifyTotp(secret, trimmed, { lastStep: user.mfa_last_step });
    if (step === null) return null;
    // Conditional update makes the step check atomic: two parallel requests with one code can't both pass.
    const res = await env.DB.prepare('UPDATE users SET mfa_last_step = ? WHERE id = ? AND (mfa_last_step IS NULL OR mfa_last_step < ?)')
      .bind(step, user.id, step).run();
    return res.meta.changes ? 'totp' : null;
  }
  const norm = normaliseRecoveryCode(trimmed);
  if (norm.length !== 8) return null;
  const hash = await sha256Hex(`${user.id}:${norm}`);
  const res = await env.DB.prepare('UPDATE mfa_recovery_codes SET used_at = ? WHERE user_id = ? AND code_hash = ? AND used_at IS NULL')
    .bind(nowIso(), user.id, hash).run();
  return res.meta.changes ? 'recovery' : null;
}

/** Per-account brake on code guessing, independent of which ticket or session is used. */
export const limitCodeAttempts = (c: Ctx, userId: string) =>
  hit(c.env.DB, `mfa:${userId}`, 10, 900, 'Too many code attempts. Wait 15 minutes and try again.');

// ── Email codes (admins) ─────────────────────────────────────────────────────────

/** Who also gets the sign-in code by email at each login. */
export const emailsSignInCode = (u: Pick<UserRow, 'role' | 'mfa_enabled_at'>) => u.role === 'admin' && !!u.mfa_enabled_at;
export const EMAIL_CODE_MAX_SENDS = 3;
export const EMAIL_CODE_RESEND_SECONDS = 30;

/** Six uniformly random digits (rejection sampling, so no digit is more likely than another). */
export function sixDigits(): string {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / 1_000_000) * 1_000_000;
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return String(buf[0]! % 1_000_000).padStart(6, '0');
  }
}

/** a•••n@example.com: enough to recognise the address, not enough to harvest it. */
export function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@');
  const shown = name.length <= 2 ? `${name[0] ?? ''}•` : `${name[0]}•••${name[name.length - 1]}`;
  return `${shown}@${domain}`;
}

const emailCodeHash = (ticketHash: string, code: string) => sha256Hex(`email:${ticketHash}:${code}`);

/**
 * Emails a fresh code for this sign-in attempt (replacing any earlier one). Returns the masked address,
 * or null if it was not sent (email not configured, too many sends, or sent seconds ago).
 */
export async function emailSignInCode(c: Ctx, user: UserRow, ticket: string): Promise<string | null> {
  const ticketHash = await sha256Hex(ticket);
  const row = await c.env.DB.prepare('SELECT email_sends, email_sent_at, expires_at FROM mfa_challenges WHERE id = ? AND user_id = ?')
    .bind(ticketHash, user.id).first<{ email_sends: number; email_sent_at: string | null; expires_at: string }>();
  if (!row || row.expires_at < nowIso()) return null;
  if (row.email_sends >= EMAIL_CODE_MAX_SENDS) return null;
  if (row.email_sent_at && Date.now() - Date.parse(row.email_sent_at) < EMAIL_CODE_RESEND_SECONDS * 1000) return null;
  await hit(c.env.DB, `mfa-email:${user.id}`, 8, 3600, 'Too many sign-in emails. Use your authenticator app, or wait an hour.');
  const code = sixDigits();
  await c.env.DB.prepare('UPDATE mfa_challenges SET email_code_hash = ?, email_sends = email_sends + 1, email_sent_at = ? WHERE id = ?')
    .bind(await emailCodeHash(ticketHash, code), nowIso(), ticketHash).run();
  const cf = (c.req.raw as Request & { cf?: { city?: string; country?: string } }).cf;
  const place = [cf?.city, cf?.country].filter(Boolean).join(', ') || 'an unknown place';
  const msg = signInCodeEmail({ name: user.name.split(/\s+/)[0] ?? user.name, code, minutes: MFA_CHALLENGE_MINUTES, place, when: new Date().toUTCString() });
  const sent = await sendEmail(c.env, { to: user.email, toName: user.name, ...msg });
  // Local development has no email service: the code is logged by sendEmail instead.
  return sent || !c.env.BREVO_API_KEY ? maskEmail(user.email) : null;
}

/** Checks a 6-digit code against the email code for this ticket (constant-time). */
export async function verifyEmailCode(ticketHash: string, storedHash: string | null, code: string): Promise<boolean> {
  if (!storedHash || !/^\d{6}$/.test(code.replace(/\s/g, ''))) return false;
  return timingSafeEqual(await emailCodeHash(ticketHash, code.replace(/\s/g, '')), storedHash);
}

export async function createChallenge(db: D1Database, userId: string): Promise<string> {
  const ticket = randomToken(32);
  const expires = new Date(Date.now() + MFA_CHALLENGE_MINUTES * 60_000).toISOString();
  await db.batch([
    db.prepare('DELETE FROM mfa_challenges WHERE user_id = ? OR expires_at < ?').bind(userId, nowIso()),
    db.prepare('INSERT INTO mfa_challenges (id, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256Hex(ticket), userId, expires),
  ]);
  return ticket;
}
