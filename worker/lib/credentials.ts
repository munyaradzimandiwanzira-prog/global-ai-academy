/**
 * Signed certificates: Open Badges 3.0 credentials (W3C Verifiable Credentials 2.0 data model),
 * secured as a VC-JWT signed with Ed25519 (EdDSA).
 *
 * The private key lives only in the CERT_SIGNING_JWK secret. Anyone can check a certificate with
 * the public keys served at /.well-known/jwks.json, so a credential stays verifiable even when
 * someone only has the file and not the link.
 */
import { SignJWT, jwtVerify, importJWK, createLocalJWKSet, errors, type JWK, type JWTPayload } from 'jose';
import { CERTIFICATE, ISSUER } from '@shared/config';

export const VC_TYP = 'vc+jwt';
const ALG = 'EdDSA';

export interface SigningKey {
  kid: string;
  privateJwk: JWK;
}

type KeyEnv = Pick<Env, 'CERT_SIGNING_JWK' | 'CERT_SIGNING_KID' | 'CERT_RETIRED_JWKS'>;

/** The current signing key, or null when signing is not configured (certificates are then issued unsigned). */
export function signingKey(env: KeyEnv): SigningKey | null {
  if (!env.CERT_SIGNING_JWK) return null;
  let jwk: JWK;
  try {
    jwk = JSON.parse(env.CERT_SIGNING_JWK) as JWK;
  } catch {
    console.error('[credentials] CERT_SIGNING_JWK is not valid JSON; certificates will be unsigned.');
    return null;
  }
  if (jwk.kty !== 'OKP' || jwk.crv !== 'Ed25519' || !jwk.d || !jwk.x) {
    console.error('[credentials] CERT_SIGNING_JWK must be a private Ed25519 JWK; certificates will be unsigned.');
    return null;
  }
  const kid = env.CERT_SIGNING_KID || jwk.kid;
  if (!kid) {
    console.error('[credentials] Set CERT_SIGNING_KID (or a kid in the JWK); certificates will be unsigned.');
    return null;
  }
  return { kid, privateJwk: jwk };
}

/** Public half of a JWK: never let `d` (the private part) leave the Worker. */
export function toPublicJwk(jwk: JWK, kid: string): JWK {
  return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, kid, alg: ALG, use: 'sig' };
}

/** Every key a verifier should trust: the current one plus retired ones kept for old certificates. */
export function publicJwks(env: KeyEnv): { keys: JWK[] } {
  const keys: JWK[] = [];
  const current = signingKey(env);
  if (current) keys.push(toPublicJwk(current.privateJwk, current.kid));
  if (env.CERT_RETIRED_JWKS) {
    try {
      for (const k of JSON.parse(env.CERT_RETIRED_JWKS) as JWK[]) {
        if (k.kty === 'OKP' && k.crv === 'Ed25519' && k.x && k.kid && !k.d) keys.push(toPublicJwk(k, k.kid));
      }
    } catch {
      console.error('[credentials] CERT_RETIRED_JWKS is not valid JSON; ignoring it.');
    }
  }
  return { keys };
}

export const issuerId = (base: string) => `${base}${ISSUER.path}`;
export const verifyUrl = (base: string, code: string) => `${base}/verify/${code}`;
export const achievementId = (base: string, trackId: string, level: string) => `${base}/achievements/${trackId}/${level}`;

/** The public profile of the issuing organisation (an Open Badges `Profile`). */
export function issuerProfile(base: string) {
  return {
    '@context': ['https://www.w3.org/ns/credentials/v2', 'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json'],
    id: issuerId(base),
    type: ['Profile'],
    name: ISSUER.name,
    url: base,
    description: `${ISSUER.name} issues certificates for learning on ${ISSUER.platform}. Check any certificate at ${base}/verify.`,
    address: { type: ['Address'], addressLocality: 'Harare', addressCountry: 'Zimbabwe', addressCountryCode: 'ZW' },
  };
}

/** When a certificate for this track stops being valid, or null if it never expires. */
export function validUntilFor(category: string | undefined, issuedAt: string): string | null {
  if (!category || !CERTIFICATE.expiringCategories.includes(category)) return null;
  const d = new Date(issuedAt);
  d.setUTCFullYear(d.getUTCFullYear() + CERTIFICATE.validYears);
  return d.toISOString();
}

export interface CredentialInput {
  base: string;
  code: string;
  name: string;
  trackId: string;
  trackTitle: string;
  level: 'badge' | 'certificate' | 'diploma';
  score: number;
  issuedAt: string;
  validUntil: string | null;
}

const LEVEL_WORDS = { badge: 'Skill Badge', certificate: 'Certificate', diploma: 'Career Diploma' } as const;

/**
 * The unsigned OpenBadgeCredential. Deliberately holds no email address or account id:
 * a name and the verify URL are enough to identify the certificate, and less personal data is safer.
 */
export function buildCredential(i: CredentialInput) {
  return {
    '@context': ['https://www.w3.org/ns/credentials/v2', 'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json'],
    id: verifyUrl(i.base, i.code),
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    issuer: { id: issuerId(i.base), type: ['Profile'], name: ISSUER.name, url: i.base },
    validFrom: i.issuedAt,
    ...(i.validUntil ? { validUntil: i.validUntil } : {}),
    name: `${i.trackTitle} ${LEVEL_WORDS[i.level]}`,
    credentialSubject: {
      type: ['AchievementSubject'],
      name: i.name,
      achievement: {
        id: achievementId(i.base, i.trackId, i.level),
        type: ['Achievement'],
        achievementType: 'Certificate',
        name: i.trackTitle,
        description: `Passed the ${i.trackTitle} certification exam on ${ISSUER.platform}.`,
        criteria: { narrative: 'Completed most of the track, then passed a timed exam of randomly drawn questions with a score of 70% or more.' },
      },
      result: [{ type: ['Result'], value: `${Math.round(i.score)}%` }],
    },
  };
}

export type Credential = ReturnType<typeof buildCredential>;

/** Sign a credential as a VC-JWT. The payload is the credential itself, plus the standard JWT claims. */
export async function signCredential(credential: Credential, key: SigningKey): Promise<string> {
  const privateKey = await importJWK({ ...key.privateJwk, alg: ALG }, ALG);
  const jwt = new SignJWT({ ...credential } as unknown as JWTPayload)
    .setProtectedHeader({ alg: ALG, kid: key.kid, typ: VC_TYP })
    .setIssuer(credential.issuer.id)
    .setJti(credential.id)
    .setIssuedAt(Math.floor(Date.parse(credential.validFrom) / 1000));
  if ('validUntil' in credential && credential.validUntil) jwt.setExpirationTime(Math.floor(Date.parse(credential.validUntil) / 1000));
  return jwt.sign(privateKey);
}

export type SignatureCheck =
  | { ok: true; expired: boolean; credential: Credential }
  | { ok: false; reason: string };

/**
 * Check a VC-JWT's signature against our published keys. An expired credential still has a valid
 * signature, so it is reported as expired rather than invalid: the learner did earn it.
 */
export async function checkCredential(jwt: string, env: KeyEnv, base: string): Promise<SignatureCheck> {
  const jwks = publicJwks(env);
  if (!jwks.keys.length) return { ok: false, reason: 'Certificate signing is not set up on this server.' };
  const keySet = createLocalJWKSet(jwks);
  const options = { issuer: issuerId(base), algorithms: [ALG], typ: VC_TYP };
  try {
    const { payload } = await jwtVerify(jwt, keySet, options);
    return { ok: true, expired: false, credential: payload as unknown as Credential };
  } catch (err) {
    // jose checks the signature before the claims, so an expiry error means the signature was good.
    if (err instanceof errors.JWTExpired) return { ok: true, expired: true, credential: err.payload as unknown as Credential };
    if (err instanceof errors.JWKSNoMatchingKey) return { ok: false, reason: 'Signed with a key this academy does not recognise.' };
    if (err instanceof errors.JWSSignatureVerificationFailed) return { ok: false, reason: 'The signature does not match: this certificate has been altered.' };
    if (err instanceof errors.JWTClaimValidationFailed) return { ok: false, reason: 'This credential was not issued by this academy.' };
    return { ok: false, reason: 'This is not a valid signed certificate.' };
  }
}

/** The certificate code a credential points at (the last part of its verify URL). */
export function codeFromCredential(credential: Credential, base: string): string | null {
  const prefix = `${base}/verify/`;
  return typeof credential.id === 'string' && credential.id.startsWith(prefix) ? credential.id.slice(prefix.length) : null;
}
