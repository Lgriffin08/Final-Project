// scrypt password hash/verify with OWASP parameters. Run: node scrypt-password.mjs
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';

const N = 2 ** 17, r = 8, p = 1, KEYLEN = 64;
const maxmem = 256 * 1024 * 1024; // N=2^17 needs 128*N*r = 128 MiB, above Node's 32 MiB default

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const hash = scryptSync(pw.normalize('NFKC'), salt, KEYLEN, { N, r, p, maxmem });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(pw.normalize('NFKC'), Buffer.from(saltHex, 'hex'), expected.length, { N, r, p, maxmem });
  return timingSafeEqual(actual, expected); // constant-time compare
}

const t0 = Date.now();
const stored = hashPassword('correct horse battery staple');
console.log('format ok:', /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/.test(stored), `(${Date.now() - t0} ms)`);
assert.ok(verifyPassword('correct horse battery staple', stored));
assert.ok(!verifyPassword('wrong', stored));
assert.ok(!verifyPassword('x', 'garbage'));
assert.notEqual(hashPassword('same'), hashPassword('same')); // unique salt each time
console.log('OK: scrypt N=2^17 r=8 p=1 hash/verify');
