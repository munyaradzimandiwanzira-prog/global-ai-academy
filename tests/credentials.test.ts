import { describe, expect, it, beforeAll } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT, importJWK } from 'jose';
import {
  buildCredential, checkCredential, codeFromCredential, publicJwks, signCredential, signingKey, validUntilFor, issuerProfile,
} from '../worker/lib/credentials';
import { ISSUER } from '../shared/config';

const BASE = 'https://skurulearning.com';
let env: { CERT_SIGNING_JWK: string; CERT_SIGNING_KID: string; CERT_RETIRED_JWKS?: string };

async function newKey(kid: string) {
  const { privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519', extractable: true });
  return { ...(await exportJWK(privateKey)), kid };
}

const input = (over: Partial<Parameters<typeof buildCredential>[0]> = {}) => ({
  base: BASE, code: 'GAA-ABCD-EFGH', name: 'Rudo Moyo', trackId: 'python', trackTitle: 'Python',
  level: 'certificate' as const, score: 87, issuedAt: '2026-12-01T10:00:00.000Z', validUntil: null, ...over,
});

beforeAll(async () => {
  env = { CERT_SIGNING_JWK: JSON.stringify(await newKey('test-key')), CERT_SIGNING_KID: 'test-key' };
});

describe('signed certificates', () => {
  it('names Global Artificial Intelligence Academy as the issuer', () => {
    const cred = buildCredential(input());
    expect(cred.issuer.name).toBe('Global Artificial Intelligence Academy');
    expect(ISSUER.platform).toBe('Skuru Learning');
    expect(cred.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);
    expect(issuerProfile(BASE).name).toBe(ISSUER.name);
  });

  it('round-trips: a signed credential verifies and points back at its code', async () => {
    const jwt = await signCredential(buildCredential(input()), signingKey(env)!);
    const check = await checkCredential(jwt, env, BASE);
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.expired).toBe(false);
      expect(codeFromCredential(check.credential, BASE)).toBe('GAA-ABCD-EFGH');
      expect(check.credential.credentialSubject.name).toBe('Rudo Moyo');
    }
  });

  it('detects tampering: changing the name breaks the signature', async () => {
    const jwt = await signCredential(buildCredential(input()), signingKey(env)!);
    const [h, p, sig] = jwt.split('.');
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
    payload.credentialSubject.name = 'Someone Else';
    const forged = [h, Buffer.from(JSON.stringify(payload)).toString('base64url'), sig].join('.');
    const check = await checkCredential(forged, env, BASE);
    expect(check.ok).toBe(false);
  });

  it('rejects a credential signed with a key the academy does not publish', async () => {
    const stranger = { CERT_SIGNING_JWK: JSON.stringify(await newKey('stranger')), CERT_SIGNING_KID: 'stranger' };
    const jwt = await signCredential(buildCredential(input()), signingKey(stranger)!);
    const check = await checkCredential(jwt, env, BASE);
    expect(check.ok).toBe(false);
  });

  it('rejects a correctly signed token from a different issuer', async () => {
    const key = signingKey(env)!;
    const jwt = await new SignJWT({ hello: 'world' })
      .setProtectedHeader({ alg: 'EdDSA', kid: key.kid, typ: 'vc+jwt' })
      .setIssuer('https://evil.example/issuer')
      .sign(await importJWK({ ...key.privateJwk, alg: 'EdDSA' }, 'EdDSA'));
    expect((await checkCredential(jwt, env, BASE)).ok).toBe(false);
  });

  it('reports an expired credential as expired, not invalid', async () => {
    const jwt = await signCredential(buildCredential(input({ issuedAt: '2020-01-01T00:00:00.000Z', validUntil: '2022-01-01T00:00:00.000Z' })), signingKey(env)!);
    const check = await checkCredential(jwt, env, BASE);
    expect(check).toMatchObject({ ok: true, expired: true });
  });

  it('keeps verifying certificates signed with a retired key after rotation', async () => {
    const oldJwt = await signCredential(buildCredential(input()), signingKey(env)!);
    const oldPublic = publicJwks(env).keys[0];
    const rotated = { CERT_SIGNING_JWK: JSON.stringify(await newKey('new-key')), CERT_SIGNING_KID: 'new-key', CERT_RETIRED_JWKS: JSON.stringify([oldPublic]) };
    expect(publicJwks(rotated).keys.map((k) => k.kid)).toEqual(['new-key', 'test-key']);
    expect((await checkCredential(oldJwt, rotated, BASE)).ok).toBe(true);
  });

  it('never publishes the private part of a key', () => {
    for (const k of publicJwks(env).keys) expect(k).not.toHaveProperty('d');
  });

  it('ignores a retired key that accidentally includes its private part', async () => {
    const leaked = await newKey('leaked');
    const withLeak = { ...env, CERT_RETIRED_JWKS: JSON.stringify([leaked]) };
    expect(publicJwks(withLeak).keys.map((k) => k.kid)).toEqual(['test-key']);
  });

  it('turns signing off cleanly when the secret is missing or malformed', () => {
    expect(signingKey({})).toBeNull();
    expect(signingKey({ CERT_SIGNING_JWK: 'not json' })).toBeNull();
    expect(publicJwks({}).keys).toEqual([]);
  });

  it('keeps personal data out of the credential', () => {
    const json = JSON.stringify(buildCredential(input()));
    expect(json).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/); // no email addresses
  });

  it('expires AI tracks after two years and leaves foundations open-ended', () => {
    expect(validUntilFor('ai', '2026-12-01T10:00:00.000Z')).toBe('2028-12-01T10:00:00.000Z');
    expect(validUntilFor('agentic', '2026-12-01T10:00:00.000Z')).toBe('2028-12-01T10:00:00.000Z');
    expect(validUntilFor('languages', '2026-12-01T10:00:00.000Z')).toBeNull();
    expect(validUntilFor(undefined, '2026-12-01T10:00:00.000Z')).toBeNull();
  });
});
