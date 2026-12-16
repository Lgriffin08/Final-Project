// Post-deploy smoke checks. Run: node smoke-check.mjs https://your-site.netlify.app
// Self-test against a local fake site: node smoke-check.mjs --self-test
import http from 'node:http';
import assert from 'node:assert/strict';

export async function smoke(base) {
  const checks = [
    ['home 200 + CSP', async () => { const r = await fetch(base + '/'); return r.status === 200 && /connect-src 'self'/.test(r.headers.get('content-security-policy') || ''); }],
    ['manifest served', async () => (await fetch(base + '/manifest.webmanifest')).status === 200],
    ['sw.js no-cache', async () => /no-cache/.test((await fetch(base + '/sw.js')).headers.get('cache-control') || '')],
    ['words API answers', async () => { const r = await fetch(base + '/api/words?mode=rhyme&word=heart'); return r.status === 200 && Array.isArray((await r.json()).results); }],
    ['agents API needs auth', async () => (await fetch(base + '/api/agents')).status === 401],
    ['no secrets in home', async () => !/sk-ant-|github_pat_|ghp_/.test(await (await fetch(base + '/')).text())],
  ];
  const out = [];
  for (const [name, fn] of checks) { let ok = false; try { ok = await fn(); } catch {} out.push({ name, ok }); }
  return out;
}

if (process.argv[2] === '--self-test') {
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/') { res.writeHead(200, { 'Content-Security-Policy': "default-src 'self'; connect-src 'self'" }); return res.end('<h1>Hookline</h1>'); }
    if (u.pathname === '/manifest.webmanifest') { res.writeHead(200); return res.end('{}'); }
    if (u.pathname === '/sw.js') { res.writeHead(200, { 'Cache-Control': 'no-cache' }); return res.end(''); }
    if (u.pathname === '/api/words') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{"results":[]}'); }
    if (u.pathname === '/api/agents') { res.writeHead(401); return res.end('{}'); }
    res.writeHead(404); res.end();
  }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const results = await smoke(base);
  srv.close();
  console.table(results);
  assert.ok(results.every((r) => r.ok));
  console.log('OK: all smoke checks pass on the fake site');
} else if (process.argv[2]) {
  const results = await smoke(process.argv[2].replace(/\/$/, ''));
  console.table(results);
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
