# Netlify Functions limits

Sources:
- https://docs.netlify.com/build/functions/overview/
- https://docs.netlify.com/build/functions/background-functions/
- https://docs.netlify.com/build/functions/scheduled-functions/
(read 2026-12-16)

| Kind | Time limit | Notes |
| --- | --- | --- |
| Synchronous | 60 s | Request/response payload 6 MB. |
| Streaming response | 60 s, 20 MB | Return a `ReadableStream` body. |
| Background (`config.background = true` or `-background` name) | 15 min | Client gets `202` at once; no response body; retried after 1 min and 2 min on error, so handlers must be idempotent. Available on the Free plan. |
| Scheduled | 30 s | Cron in `config.schedule`. |

- Memory 1024 MB default, configurable up to 4096 MB on higher plans.
- Modern signature: `export default async (req: Request, context: Context) => Response`, plus `export const config = { path: "/api/x" }`.
- Code-based rate limiting (`config.rateLimit { windowLimit, windowSize ≤ 180 s, aggregateBy: ["ip","domain"] }`) works on all plans.
- Env vars set in `netlify.toml` are **not** available to functions. Set secrets in the Netlify UI/CLI. On the Free plan there are no env var scopes, so secrets are visible to builds too (D5).

Design consequence for Hookline: a Claude proposal job can exceed 60 s, so it runs as a background function writing state to Blobs, and the UI polls a sync status endpoint.
