# Datamuse API key change (February 2027)

Source: https://www.datamuse.com/api/ (notice at top of page, read 2026-12-16)

- From **February 1, 2027** an API key is required. Each key gets **100,000 requests per day**.
- Before that date the API is free and keyless.
- Datamuse asks apps to credit it ("Powered by Datamuse" with a link). Hookline shows this under results.

## What Hookline does
- The key lives only in the Netlify env var `DATAMUSE_API_KEY`, read only by `netlify/functions/words.mts` at request time. It never ships to the browser or a build script (D5).
- If the var is unset, the function calls without a key. That works until Feb 1, 2027.
- Getting the key is a **lead-only task**. It's on the checklist in `docs/README.md`.
- Heavy CDN caching keeps usage far below the cap (see `caching.md`).
