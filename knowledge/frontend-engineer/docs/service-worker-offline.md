# Service worker and offline

Sources:
- https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
- https://web.dev/learn/pwa/service-workers
- https://web.dev/learn/pwa/caching
(read 2026-12-16)

- Lifecycle:
  - `register('/sw.js')` → `install` (precache the shell, `event.waitUntil(...)`) → `activate` (delete old versioned caches, `clients.claim()`) → `fetch`.
  - A new worker waits until all tabs close unless it calls `skipWaiting()`. Better UX: show "Update available", and on tap post `SKIP_WAITING`, then reload on `controllerchange`.
- Scope: a worker at `/sw.js` controls the whole origin. Serve `sw.js` with `Cache-Control: no-cache` so updates are found. Browsers also check for updates at least every 24 h.
- Strategies:
  - **Cache first** for the versioned app shell (HTML, CSS, JS, icons).
  - **Network first, falling back to cache** for `/api/words` (fresh when online, last answer offline). Only cache `200` responses.
  - **Never cache** authenticated or console requests (`/api/auth`, `/api/agents`, `/api/jobs`, `/api/proposals`, `/console.html`).
  - Only handle `GET`.
- The offline notebook data lives in IndexedDB (or localStorage for small data), not the HTTP cache. Ask for `navigator.storage.persist()` so the browser is less likely to evict it.
- Test offline in Playwright with `context.setOffline(true)` after the worker controls the page.
