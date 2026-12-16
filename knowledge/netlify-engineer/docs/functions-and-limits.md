# Netlify Functions

Sources:
- https://docs.netlify.com/build/functions/get-started/
- https://docs.netlify.com/build/functions/optional-configuration/
- https://docs.netlify.com/build/functions/background-functions/
- https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
(read 2026-12-16)

- Location: `netlify/functions/<name>.mts` (TypeScript ESM). Modern signature:
  ```ts
  import type { Context, Config } from "@netlify/functions";
  export default async (req: Request, context: Context) => new Response("ok");
  export const config: Config = { path: "/api/hello" };
  ```
- `config.path` routes the function directly; no redirect is needed. `config.method` can limit HTTP methods. `context.params` holds path params, `context.ip` the client IP.
- Limits:
  - Synchronous: 60 s, 6 MB payload.
  - Streaming: return a `ReadableStream` body; 60 s and 20 MB.
  - Background (`config.background = true`): 15 min, returns 202, no body, retried after 1 and 2 min, Free plan OK.
  - Scheduled: 30 s.
  - Memory: 1024 MB default.
- Code-based rate limit (all plans): `config.rateLimit = { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] }`. `windowSize` is at most 180 s. Over the limit, Netlify returns 429 (or set `action: "rewrite"`).
- Read env vars with `Netlify.env.get("NAME")` or `process.env.NAME` at request time, never at module top-level in build scripts.
- `included_files` in `[functions]` bundles extra files (e.g. generated JSON).
