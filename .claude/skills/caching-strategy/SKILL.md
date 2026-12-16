---
name: caching-strategy
description: "Hookline caching across layers: CDN headers on /api/words, service-worker caches, and a client LRU, to stay far below Datamuse limits and work offline. Use when touching data fetching or the service worker."
user-invocable: false
---
# Caching strategy

| Layer | Rule |
| --- | --- |
| Netlify CDN | `/api/words` responses: `Cache-Control: public, max-age=86400` plus `Netlify-CDN-Cache-Control: public, s-maxage=604800`. Normalize the query (sorted params, lowercase word) so equal queries share a cache entry. |
| Service worker | App shell: precached on `install`, cache-first, versioned name `hookline-v{n}`, old versions deleted on `activate`. `/api/words`: stale-while-revalidate in `hookline-words`, capped at 200 entries. |
| Never cached | `/api/auth/*`, `/api/agents/*`, `/api/jobs/*`, `/api/proposals/*`: network only. The function also sends `Cache-Control: no-store`. |
| Client memory | LRU of about 100 recent lookups, so retyping a word costs nothing. |

- Debounce search input by 300 ms. Don't query for fewer than 2 characters.
- Bump the SW cache version on every shell change. The update banner calls `skipWaiting`.
- Offline: when there's no cache hit, show "You're offline. Recent words still work" rather than an error.
