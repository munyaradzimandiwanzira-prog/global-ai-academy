import { describe, expect, it } from 'vitest';
import { emailsSignInCode, maskEmail, sixDigits, verifyEmailCode } from '../worker/lib/mfa';
import { sha256Hex } from '../worker/lib/crypto';
import { signInCodeEmail } from '../worker/lib/email';

describe('admin sign-in codes by email', () => {
  it('makes six random digits, leading zeros kept', () => {
    const codes = Array.from({ length: 2000 }, sixDigits);
    expect(codes.every((c) => /^\d{6}$/.test(c))).toBe(true);
    expect(new Set(codes).size).toBeGreaterThan(1990);
    // Every digit appears in the first place (no obvious bias).
    expect(new Set(codes.map((c) => c[0])).size).toBe(10);
  });

  it('only admins with two-step login get email codes', () => {
    expect(emailsSignInCode({ role: 'admin', mfa_enabled_at: '2026-11-08T00:00:00Z' })).toBe(true);
    expect(emailsSignInCode({ role: 'admin', mfa_enabled_at: null })).toBe(false);
    expect(emailsSignInCode({ role: 'teacher', mfa_enabled_at: '2026-11-08T00:00:00Z' })).toBe(false);
    expect(emailsSignInCode({ role: 'student', mfa_enabled_at: '2026-11-08T00:00:00Z' })).toBe(false);
  });

  it('accepts only the code for this sign-in attempt', async () => {
    const ticketHash = await sha256Hex('ticket-1');
    const stored = await sha256Hex(`email:${ticketHash}:042317`);
    expect(await verifyEmailCode(ticketHash, stored, '042317')).toBe(true);
    expect(await verifyEmailCode(ticketHash, stored, '042 317')).toBe(true);
    expect(await verifyEmailCode(ticketHash, stored, '042318')).toBe(false);
    expect(await verifyEmailCode(await sha256Hex('ticket-2'), stored, '042317')).toBe(false);
    expect(await verifyEmailCode(ticketHash, null, '042317')).toBe(false);
    expect(await verifyEmailCode(ticketHash, stored, 'ABCD-EF23')).toBe(false);
  });

  it('masks the address it was sent to', () => {
    expect(maskEmail('munyaradzimandiwanzira@gmail.com')).toBe('m•••a@gmail.com');
    expect(maskEmail('al@skurulearning.com')).toBe('a•@skurulearning.com');
  });

  it('writes an email that carries the code, the expiry and a warning', () => {
    const m = signInCodeEmail({ name: 'Munya', code: '123456', minutes: 10, place: 'Toronto, CA', when: 'Sat, 19 Dec 2026 22:00:00 GMT' });
    expect(m.subject).toBe('123456 is your Global AI Academy sign-in code');
    for (const part of [m.text, m.html]) {
      expect(part).toContain('123456');
      expect(part).toContain('10 minutes');
      expect(part).toContain('Toronto, CA');
      expect(part).toMatch(/Wasn.t you\?/);
    }
    expect(signInCodeEmail({ name: '<b>x</b>', code: '1', minutes: 1, place: '<i>', when: '' }).html).not.toContain('<b>x</b>');
  });
});
