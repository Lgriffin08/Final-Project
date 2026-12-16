// Run: node hello.test.mjs  (strips the TypeScript annotations, then imports the handler)
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const src = readFileSync(new URL('./hello.mts', import.meta.url), 'utf8')
  .replace('(req: Request): Promise<Response>', '(req)');
const dir = mkdtempSync(join(tmpdir(), 'hello-'));
writeFileSync(join(dir, 'hello.mjs'), src);
const { default: handler, config } = await import(join(dir, 'hello.mjs'));
let res = await handler(new Request('https://x.test/api/hello?name=Ada'));
assert.equal(res.status, 200);
assert.deepEqual(await res.json(), { hello: 'Ada' });
assert.match(res.headers.get('netlify-cdn-cache-control'), /s-maxage=3600/);
res = await handler(new Request('https://x.test/api/hello?name=%3Cscript%3E'));
assert.equal(res.status, 400);
assert.equal(res.headers.get('cache-control'), 'no-store');
assert.equal(config.path, '/api/hello');
assert.ok(config.rateLimit.windowSize <= 180);
console.log('OK: handler returns 200/400 with its own cache headers; config valid');
