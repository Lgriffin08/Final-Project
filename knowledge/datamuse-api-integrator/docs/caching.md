# Caching `/api/words`

Sources:
- Netlify caching overview: https://docs.netlify.com/build/caching/caching-overview/
- Netlify custom headers (static files only): https://docs.netlify.com/manage/routing/headers/
- MDN Cache-Control: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control

Key facts:
- `netlify.toml` `[[headers]]` and `_headers` apply only to files Netlify serves from its own store. **They do not apply to function responses.** The function must set its own cache headers.
- Netlify reads `Netlify-CDN-Cache-Control` (CDN only, stripped before the browser) and `CDN-Cache-Control`. Plain `Cache-Control` drives the browser.
- Recommended for word lookups (answers change rarely):
  - `Cache-Control: public, max-age=3600`
  - `Netlify-CDN-Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`
- Keys must be normalised so the CDN can share hits: lower-case, trimmed word, and fixed parameter order.
- Never cache error responses (`Cache-Control: no-store` on 4xx/5xx).
- Layers: CDN (shared) → service worker cache (offline, per device) → in-memory LRU in the page (per session).
