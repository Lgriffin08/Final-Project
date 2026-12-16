// Stateless HMAC-signed session cookie. Run: node signed-session.mjs
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';

const b64u = (b) => Buffer.from(b).toString('base64url');
const sign = (data, secret) => createHmac('sha256', secret).update(data).digest('base64url');

export function issue(secret, now = Date.now(), ttlMs = 8 * 3600e3) {
  const payload = b64u(JSON.stringify({ sid: randomBytes(16).toString('hex'), exp: now + ttlMs }));
  const value = `${payload}.${sign(payload, secret)}`;
  return { value, header: `hl_session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${ttlMs / 1000}` };
}

export function verify(value, secret, now = Date.now()) {
  const [payload, mac] = String(value).split('.');
  if (!payload || !mac) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(payload, secret));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return data.exp > now ? data : null; // server-side expiry, not just Max-Age
}

const secret = randomBytes(32);
const { value, header } = issue(secret);
assert.ok(verify(value, secret));
assert.equal(verify(value, randomBytes(32)), null, 'other secret');
const [p, m] = value.split('.');
const forged = b64u(JSON.stringify({ sid: 'x', exp: Date.now() + 1e12 }));
assert.equal(verify(`${forged}.${m}`, secret), null, 'tampered payload');
assert.equal(verify(value, secret, Date.now() + 9 * 3600e3), null, 'expired');
assert.match(header, /HttpOnly; Secure; SameSite=Strict; Path=\/api/);
console.log(header.replace(/=[^;]+;/, '=<redacted>;'));
console.log('OK: signed cookie rejects forgery, wrong secret and expiry');
