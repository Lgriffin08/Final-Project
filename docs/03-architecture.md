# 03 — Architecture: a static Netlify site plus Netlify Functions

Sources (read 2026-12-16): Netlify [Functions overview](https://docs.netlify.com/build/functions/overview/),
[Configuration for functions](https://docs.netlify.com/build/functions/configuration/),
[Functions API reference](https://docs.netlify.com/build/functions/api/),
[Background Functions](https://docs.netlify.com/build/functions/background-functions/),
[Environment variables and functions](https://docs.netlify.com/build/functions/environment-variables/),
[Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/),
[Rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/),
[Create deploys](https://docs.netlify.com/deploy/create-deploys/),
[Build hooks](https://docs.netlify.com/build/configure-builds/build-hooks/).

## Platform limits that shape the design

These are the current defaults from Netlify's configuration page. Older
blog posts quote 10 s and 26 s, which are out of date.

| Limit | Value | Configurable? |
| --- | --- | --- |
| Synchronous function execution | **60 s** | No |
| Streaming function execution | **60 s**, 20 MB response | No |
| Background function execution | **15 min**; the client gets an immediate empty `202`. Retries after 1 min, then 2 min, on error. **No response streaming** | No |
| Scheduled function execution | 30 s | No |
| Buffered request/response payload | 6 MB (≈4.5 MB for binary because of Base64) | No |
| Memory | 1024 MB default, 1024–4096 configurable | Yes |
| Blobs object size / key / metadata | 5 GB / 600 bytes / 2 KB | — |
| Blobs consistency | **Eventual** by default (updates propagate within 60 s). `consistency: "strong"` per store or per read | Yes |
| Env vars in `netlify.toml` | **Not available to functions.** Set them in the UI, CLI or API (no scopes on the Free plan, see D5) | — |
| Env var changes | Apply only to **new deploys** | — |

## Repository layout

```
/
├── public/                     # static site, published as-is
│   ├── index.html              # rhyme finder + notebook
│   ├── console.html            # Agent Console (doc 04)
│   ├── offline.html
│   ├── manifest.webmanifest
│   ├── sw.js                   # service worker (doc 02)
│   ├── icons/ …
│   └── src/                    # ES modules, no framework needed
│       ├── app.js
│       ├── lib/fit.js          # pure Fit-score function (doc 01)
│       ├── lib/datamuse.js     # calls /api/words, never datamuse directly
│       └── console/…
├── netlify/functions/          # server code. NEVER in the agent allow-list. Contract: docs/api.md
│   ├── words.mts               # GET  /api/words        Datamuse proxy + cache headers
│   ├── auth-login.mts          # POST /api/auth/login   password → session cookie
│   ├── auth-logout.mts         # POST /api/auth/logout
│   ├── auth-session.mts        # GET  /api/auth/session is the cookie valid?
│   ├── agents-list.mts         # GET  /api/agents       reads generated agents.json
│   ├── agent-chat.mts          # POST /api/agents/chat  streaming chat (≤60 s)
│   ├── jobs-start.mts          # POST /api/jobs         sync: validate, queue, start background (ADR 003)
│   ├── agent-job-background.mts # POST /api/internal/jobs/run  background: code proposal (≤15 min)
│   ├── job-status.mts          # GET  /api/jobs/:id     poll status/result from Blobs
│   ├── job-cancel.mts          # POST /api/jobs/:id/cancel
│   ├── proposal-get.mts        # GET  /api/proposals/:id  summary, files, diff, nonce
│   ├── proposal-approve.mts    # POST /api/proposals/:id/approve → GitHub commit
│   ├── proposal-reject.mts     # POST /api/proposals/:id/reject
│   ├── cleanup-scheduled.mts   # daily housekeeping of old Blobs records (optional in release 1)
│   └── _shared/                # http, auth, stores, ratelimit, ids, jobs, allowlist, github, anthropic, agents (docs/api.md §9)
├── .claude/agents/*.md         # the synthetic team (name, model, personality)
├── scripts/build-agents.mjs    # build step: .claude/agents/*.md → public/agents.json
├── tests/ (unit + e2e)
├── docs/
├── netlify.toml
└── package.json
```

### `netlify.toml` (sketch)

```toml
[build]
  command = "node scripts/build-agents.mjs && npm test"
  publish = "public"

[functions]
  directory = "netlify/functions"

[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"
```

`connect-src 'self'` works only because the browser never calls Datamuse,
Anthropic or GitHub directly. Every call goes through `/api/*`. That's
deliberate (doc 04).

## Request flows

**Rhyme lookup (public, no login):** browser → `GET /api/words?rel_rhy=heart&md=fsp&topics=…`
→ function checks the query against an allow-list of Datamuse parameters
(`rel_rhy, rel_nry, sl, sp, ml, topics, md, max, qe`) and caps `max` at 100
→ `fetch("https://api.datamuse.com/words?…")` → returns JSON with
`Cache-Control: public, max-age=86400` and `Netlify-CDN-Cache-Control` so
the CDN absorbs repeats → the client computes Fit scores. Rate-limited per
IP (see below).

**Agent chat (logged in):** `POST /api/agents/chat {agent, messages}` →
check session cookie → look up the agent in the bundled `agents.json` →
stream from the Claude Messages API back to the browser as
Server-Sent Events or chunked text, within 60 s.

**Code proposal (logged in, long):** *Updated by [ADR 003](adr/003-background-jobs-sync-start-and-polling.md):*
`POST /api/jobs` is a **synchronous** function that validates the request,
applies the limits, writes a `queued` record and then starts the background
function `POST /api/internal/jobs/run`. A background function always returns
an empty `202`, so it couldn't report `401`, `409` or `429` itself. Exact
contract: [api.md §6](api.md#6-jobs-and-proposals). The rest of this
paragraph still applies.
Background functions return no body, so the job ID can't come back in the
background response. Instead,
**the client generates a UUID**, sends it in the body, and the server checks
its format and namespaces it under the session (`{sessionId}/{jobId}`) so one
caller can't read another's job. The background function runs the agent's tool loop for up to 15 min and writes
progress and the final proposal to Blobs store `jobs`
(`setJSON(id, {status, log, proposal})`). The client polls
`GET /api/jobs/:id`, which reads with **`consistency: "strong"`** so it
doesn't see stale status for up to 60 s.

**Approve → redeploy:** `POST /api/proposals/:id/approve` → re-validate →
commit to GitHub (doc 04) → Netlify's Git continuous deployment sees the
push to `main` and builds and deploys automatically. No build hook is
needed, but a build hook is the fallback if Git-triggered builds are off.

## Rate limiting

Netlify supports per-function rules in code:

```ts
export const config: Config = {
  path: "/api/agents/chat",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
```

(`windowSize` is in seconds, maximum 180. `action: "rewrite"` can send
excess traffic to a page instead of a `429`.) The project stays on the
**Netlify Free plan** (decision D5). Netlify's docs say rate limiting
applies to all plans, so use code-based rules and confirm after the first
deploy that they took effect. Also add an app-level fallback in `_shared/ratelimit.ts`: a per-session counter in a Blobs store
with strong consistency. It's approximate, because Blobs is last-write-wins,
but a fine backstop. Add a **daily spend cap**: count Claude API calls per
day in Blobs and refuse new chats past N.

Suggested limits: `/api/words` 120/min/IP, `/api/auth/login` 5/min/IP plus
lockout, `/api/agents/chat` 20/min, `/api/jobs` 5/hour,
`/api/proposals/*/approve` 10/hour.

## Environment variables (set in the Netlify UI, never in code or `netlify.toml`)

> **Free plan (D5):** variable scopes are a Pro-and-above feature, so on Free
> every variable is visible to the build as well as to Functions. Build
> scripts must never read or print secrets, and `scan:secrets` guards
> `public/`. See [decisions.md](decisions.md).

| Name | Used by | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | agent-chat, agent-job | Claude API key |
| `GITHUB_TOKEN` | proposal-approve | Fine-grained PAT, this repo only, Contents read/write (doc 04) |
| `GITHUB_REPO` | proposal-approve | `lgriffin08/final-project` |
| `CONSOLE_PASSWORD_HASH` | auth-login | scrypt hash of the console password, not the password itself |
| `SESSION_SECRET` | _shared/auth | ≥32 random bytes, HMAC key for session cookies |
| `DATAMUSE_API_KEY` | words | Optional until Feb 1, 2027 (doc 01) |
| `DAILY_CLAUDE_CALL_CAP` | agent-chat, agent-job | e.g. `200` |

Netlify also injects read-only `URL`, `SITE_NAME` and `SITE_ID` at runtime.
On Netlify's credit-based plans, **AI Gateway** can set provider keys
automatically. We still use our own `ANTHROPIC_API_KEY`, because the brief
requires the key in an environment variable we control.

## Tooling

- Node 22+ functions in TypeScript (`.mts`), modern `(req: Request, context: Context) => Response` signature.
- `@anthropic-ai/sdk` for Claude (doc 04), `@netlify/blobs`, `@netlify/functions` (types).
- GitHub calls with plain `fetch` against the REST API (no extra dependency).
- Local dev: `netlify dev`. It uses a sandboxed local Blobs store, so
  production data can't be read locally.
