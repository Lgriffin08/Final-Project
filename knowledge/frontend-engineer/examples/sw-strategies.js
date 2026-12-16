// Hookline-style service worker. Pure routing in route(); handlers below.
const VERSION = 'v1';
const SHELL = `shell-${VERSION}`, API = `api-${VERSION}`;
const SHELL_FILES = ['/', '/index.html', '/styles/app.css', '/src/app.js', '/manifest.webmanifest', '/icons/icon-192.png'];
const NEVER = [/^\/api\/(auth|agents|jobs|proposals)/, /^\/console\.html$/, /^\/src\/console\//];

function route(method, url, origin) {
  const u = new URL(url);
  if (method !== 'GET' || u.origin !== origin) return 'passthrough';
  if (NEVER.some((re) => re.test(u.pathname))) return 'passthrough';
  if (u.pathname === '/api/words') return 'network-first';
  return 'cache-first';
}

if (typeof self !== 'undefined' && 'registration' in self) {
  self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES))));
  self.addEventListener('activate', (e) => e.waitUntil((async () => {
    for (const k of await caches.keys()) if (![SHELL, API].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })()));
  self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
  self.addEventListener('fetch', (e) => {
    const how = route(e.request.method, e.request.url, self.location.origin);
    if (how === 'passthrough') return;
    if (how === 'cache-first') {
      e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
    } else {
      e.respondWith(fetch(e.request).then(async (res) => {
        if (res.ok) (await caches.open(API)).put(e.request, res.clone());
        return res;
      }).catch(async () => (await caches.match(e.request)) ||
        new Response(JSON.stringify({ error: { code: 'offline', message: 'You are offline.' } }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    }
  });
}
if (typeof module !== 'undefined') module.exports = { route };
