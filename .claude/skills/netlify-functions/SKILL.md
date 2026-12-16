---
name: netlify-functions
description: "Writing Hookline's Netlify Functions in TypeScript: modern signature, config routing, limits, streaming and background mode. Use when creating or editing anything in netlify/functions."
user-invocable: false
---
# Netlify Functions

```ts
import type { Config, Context } from "@netlify/functions";
export default async (req: Request, context: Context) => new Response("ok");
export const config: Config = { path: "/api/words", method: "GET",
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] } };
```

- Files: `netlify/functions/<name>.mts`. Shared code: `netlify/functions/_shared/`.
- Secrets: `process.env.NAME` only. Never in `netlify.toml` (functions can't see those) and never in a response or log.
- Limits: 60 s for synchronous and streaming responses (stream `ReadableStream` bodies, up to 20 MB), 6 MB buffered payload.
- Background: set `background: true` in `config`. The caller gets an empty 202. Up to 15 min. No streaming. Failures are retried after 1 and 2 minutes, so make the job idempotent.
- Read-only env at runtime: `URL`, `SITE_NAME`, `SITE_ID`.
- Return JSON with `Response.json(data, { status })`. Error bodies are generic (`{ error: "unauthorized" }`); put details in `console.error`, redacted.
- Check the method, `Content-Type` and body size first, before any other work.
- Test with Vitest by importing the default export and calling it with `new Request(...)` and a stub context. Mock `fetch`.
