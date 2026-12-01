#!/usr/bin/env node
/**
 * Creates the Ed25519 key that signs certificates and stores it straight into Cloudflare as Worker
 * secrets. The private key is piped to `wrangler secret put` and never printed or written to disk.
 *
 *   npm run cert:keygen            # create a key and store CERT_SIGNING_JWK + CERT_SIGNING_KID
 *   npm run cert:keygen -- --dry   # create a key and print only its PUBLIC half (nothing stored)
 *
 * Rotating later: run this again, then add the OLD public key to CERT_RETIRED_JWKS so certificates
 * signed with it keep verifying.
 */
import { spawnSync } from 'node:child_process';
import { generateKeyPair, exportJWK } from 'jose';

const dry = process.argv.includes('--dry');
const now = new Date();
const kid = `gaia-${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

const { privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519', extractable: true });
const jwk = { ...(await exportJWK(privateKey)), kid, alg: 'EdDSA' };
const publicJwk = { kty: jwk.kty, crv: jwk.crv, x: jwk.x, kid, alg: 'EdDSA', use: 'sig' };

if (dry) {
  console.log('Dry run: nothing stored. Public key of a throwaway key pair:');
  console.log(JSON.stringify(publicJwk, null, 2));
  process.exit(0);
}

function putSecret(name, value) {
  const res = spawnSync('npx', ['wrangler', 'secret', 'put', name], { input: value, stdio: ['pipe', 'inherit', 'inherit'] });
  if (res.status !== 0) {
    console.error(`\nCould not store ${name}. Check you are logged in (npx wrangler login) and try again.`);
    process.exit(res.status ?? 1);
  }
}

console.log(`Storing a new certificate signing key (key id ${kid}) as Cloudflare secrets…`);
putSecret('CERT_SIGNING_JWK', JSON.stringify(jwk));
putSecret('CERT_SIGNING_KID', kid);
console.log(`\nDone. New certificates are now signed with key ${kid}.`);
console.log('Public key (safe to share; also served at /.well-known/jwks.json):');
console.log(JSON.stringify(publicJwk, null, 2));
