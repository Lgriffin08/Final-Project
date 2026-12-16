# Hookline API contract (`/api/*`)

Owner: software-architect (Ada). Status: **release 1 contract, v1**. Written
2026-12-16 from docs [03](03-architecture.md), [04](04-agent-console-and-security.md),
[backlog](backlog.md) and [decisions](decisions.md).

**Change this contract before changing the code.** If an implementation
needs something that isn't in this file, ask the architect through the
orchestrator first.

Related ADRs:
[001 single commit through the Git Database API](adr/001-single-commit-git-database-api.md) ·
[002 Blobs strong consistency and key scoping](adr/002-blobs-strong-consistency-and-key-scoping.md) ·
[003 background jobs: sync start, background run, polling](adr/003-background-jobs-sync-start-and-polling.md) ·
[004 stateless HMAC session cookie](adr/004-stateless-hmac-session-cookie.md)

---

## 0. Summary

| # | Method | Path | Auth | Function file | Kind | Rate limit |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api/words` | no | `words.mts` | sync | 120/min/IP (Netlify) |
| 2 | POST | `/api/auth/login` | no | `auth-login.mts` | sync | 5/min/IP (Netlify) + lockout (Blobs) |
| 3 | POST | `/api/auth/logout` | no | `auth-logout.mts` | sync | 30/min/IP (Netlify) |
| 4 | GET | `/api/auth/session` | cookie | `auth-session.mts` | sync | 60/min/IP (Netlify) |
| 5 | GET | `/api/agents` | cookie | `agents-list.mts` | sync | 60/min/IP (Netlify) |
| 6 | POST | `/api/agents/chat` | cookie | `agent-chat.mts` | streaming (SSE) | 20/min/IP (Netlify) + 20/min/session (Blobs) + daily cap |
| 7 | POST | `/api/jobs` | cookie | `jobs-start.mts` | sync, starts #8 | 5/180 s/IP (Netlify) + **5/hour site-wide** (Blobs) + 1 active job/session + daily cap |
| 8 | POST | `/api/internal/jobs/run` | cookie (forwarded) | `agent-job-background.mts` | **background** (15 min) | called only by #7 |
| 9 | GET | `/api/jobs/:id` | cookie | `job-status.mts` | sync | 90/min/IP (Netlify) |
| 10 | POST | `/api/jobs/:id/cancel` | cookie | `job-cancel.mts` | sync | 20/min/IP (Netlify) |
| 11 | GET | `/api/proposals/:id` | cookie | `proposal-get.mts` | sync | 60/min/IP (Netlify) |
| 12 | POST | `/api/proposals/:id/approve` | cookie + nonce | `proposal-approve.mts` | sync | 5/min/IP (Netlify) + **10/hour site-wide** (Blobs) |
| 13 | POST | `/api/proposals/:id/reject` | cookie + nonce | `proposal-reject.mts` | sync | 20/min/IP (Netlify) |
| — | (schedule) | none | none | `cleanup-scheduled.mts` | scheduled, 30 s | daily, optional in release 1 |

All function files live in `netlify/functions/`. Netlify's `windowSize` is
at most 180 s, so **hourly limits can't be expressed in `config.rateLimit`**.
They are enforced in code with Blobs counters (§2.6).

Changes from the doc 03 sketch (see ADR 003): `POST /api/jobs` is now a
**synchronous** starter, and the background work moved to
`agent-job-background.mts`. `auth-session`, `job-cancel` and `proposal-get`
are new.

---

## 1. Platform limits this contract is designed within

| Limit (Netlify, doc 03) | Value | How Hookline stays inside it |
| --- | --- | --- |
| Sync function | 60 s | Every sync handler has an internal budget: words upstream 8 s, approve 45 s overall, other handlers do no slow I/O |
| Streaming function | 60 s, 20 MB | Chat aborts the upstream call at **50 s** and ends the stream with `stopReason: "server_time_limit"` |
| Background function | 15 min, empty `202`, no streaming, retried after 1 min and 2 min on unhandled error | Soft stop at **13 min** (`timeout`), max 15 tool rounds, idempotent start, handled errors don't throw (so no retry) |
| Buffered payload | 6 MB | Largest request: chat at 400 KB. Largest response: proposal GET at about 1 MB (diff capped at 512 KB) |
| Blobs key | 600 bytes, no leading `/` | Longest key is `{sid}/{uuid}/cancel` = 43 + 1 + 36 + 7 = 87 bytes |
| Blobs metadata | 2 KB | Not used |
| Blobs consistency | eventual (up to 60 s) by default | Every store in this contract is opened with `consistency: "strong"` (ADR 002) |
| Env vars in `netlify.toml` | not visible to functions | All config comes from the Netlify UI. On the Free plan builds can see them too (D5), so build scripts never read them |

---

## 2. Conventions that apply to every endpoint

### 2.1 Transport

- Same origin only. The browser calls relative paths (`/api/...`). **No CORS
  headers** are ever sent, so cross-origin reads fail by default.
- Request and response bodies are JSON (`application/json; charset=utf-8`),
  except chat, which responds with `text/event-stream`.
- Timestamps are ISO 8601 UTC strings, for example `"2026-12-16T14:03:00.000Z"`.
- IDs (`jobId`, proposal `id`) are **lowercase UUID v4**, validated with:
  `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`.
  A path ID that fails this check returns `404 not_found` (not 400), so the
  route gives no format oracle.
- Agent IDs are the agent `name` slug: `^[a-z0-9][a-z0-9-]{0,63}$`.
- JSON bodies are **strict**: unknown fields return `400 bad_request`.

### 2.2 Response headers set by every function

| Header | Value |
| --- | --- |
| `Content-Type` | `application/json; charset=utf-8` (chat: `text/event-stream; charset=utf-8`) |
| `Cache-Control` | `no-store`, **except** a `200` from `/api/words` (§3) |
| `X-Content-Type-Options` | `nosniff` (set by the function, because `netlify.toml` header rules may not apply to function responses; unverified) |

`_shared/http.ts` provides `json(data, status)` and `error(code, status, extra?)`
helpers that always set these.

### 2.3 Error body

Every error from Hookline code has this shape:

```json
{ "error": "invalid_request" }
```

Some errors add documented fields (for example `activeJobId`). Error bodies
never contain upstream messages, stack traces, env values or file content.
Details go to `console.error`, with secrets redacted.

**Netlify's own `429`** (from `config.rateLimit`) is returned before our code
runs, and its body is not our JSON. Clients must treat any `429` as "slow
down", whatever the body.

### 2.4 Error codes

| Status | `error` | Meaning |
| --- | --- | --- |
| 400 | `bad_request` | Malformed JSON, wrong types, unknown fields, failed validation |
| 401 | `unauthorized` | No session cookie, bad signature, expired, or wrong password |
| 403 | `forbidden_origin` | POST without `Origin`, or `Origin !== process.env.URL` |
| 403 | `invalid_nonce` | Approve or reject with a wrong nonce |
| 404 | `not_found` | Unknown or malformed ID, unknown agent, or another session's record (same response, no oracle) |
| 405 | `method_not_allowed` | Wrong method. Response has an `Allow` header |
| 409 | `job_running` | Another job is active for this session. Adds `activeJobId` |
| 409 | `job_id_reused` | Same `jobId` sent again with a different body |
| 409 | `main_moved` | `main` is no longer at the proposal's `baseSha`. Message for the UI: "main moved; regenerate the proposal" |
| 409 | `not_pending` | Proposal was already rejected or is invalid |
| 409 | `in_progress` | Another approve for the same proposal is running |
| 410 | `proposal_expired` | Proposal is older than 24 h |
| 413 | `payload_too_large` | Body over the endpoint's cap |
| 415 | `unsupported_media_type` | POST without `Content-Type: application/json` |
| 422 | `policy_violation` | Approve-time re-validation failed (paths, count or size). Adds `violations: string[]` |
| 429 | `rate_limited` | App-level limit hit. Has a `Retry-After` header (seconds) |
| 429 | `locked_out` | Login lockout. Has `Retry-After` |
| 429 | `daily_cap_reached` | `DAILY_CLAUDE_CALL_CAP` reached for today (UTC) |
| 500 | `internal_error` | Unexpected failure |
| 502 | `upstream_error` | Datamuse, Claude or GitHub failed |
| 503 | `not_configured` | A required env var is missing (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO`, `SESSION_SECRET`, `CONSOLE_PASSWORD_HASH`) |
| 504 | `upstream_timeout` | Upstream didn't answer within the handler's budget |

### 2.5 Order of checks (every handler)

Cheap, side-effect-free checks run first. No Blobs or network call happens
before steps 1 to 5 pass.

1. **Method.** Else `405`.
2. **Session** (protected endpoints). Verify the cookie (HMAC, expiry). Else `401`. No I/O.
3. **Origin** (every POST). `req.headers.get("origin") === process.env.URL`. Missing or different gives `403 forbidden_origin`.
4. **Content-Type** (every POST). Must start with `application/json`. Else `415`.
5. **Body size.** Reject if `Content-Length` is over the cap, and also stop reading once the cap is passed (chunked bodies have no `Content-Length`). Else `413`.
6. **Parse and validate** the JSON against the schema. Else `400`.
7. **App-level rate limits and caps** (Blobs). Else `429`.
8. Business logic.

Netlify's `config.method` also restricts routing, but handlers still check
the method themselves (step 1). Don't rely on routing alone.

### 2.6 Rate limits

**Netlify rules** (code-based, in each function's `config`):

```ts
rateLimit: { windowLimit: N, windowSize: 60, aggregateBy: ["ip", "domain"] }
```

After the first deploy, confirm they're active (D5, "Verify that code-based
rules are applied"). Requests served from the CDN cache (cached `/api/words`
responses) don't reach the function and don't count.

**App-level counters** (Blobs store `ratelimit`, strong consistency), fixed
window, record `{ "windowStart": <epoch ms>, "count": <n> }`. If
`now - windowStart >= window`, reset to `count: 1`. They are **approximate**
(last write wins, no transactions). That's acceptable for a backstop and for
cost bounding, not for anything exact.

| Key | Window | Limit | Scope | Used by |
| --- | --- | --- | --- | --- |
| `chat/{sid}` | 60 s | 20 | per session | `/api/agents/chat` |
| `hourly/jobs-start` | 3600 s | 5 | **site-wide** | `/api/jobs` (accepted new jobs only, not replays) |
| `hourly/approve` | 3600 s | 10 | **site-wide** | `/api/proposals/:id/approve` (attempts that pass steps 1 to 6) |
| `claude-calls/{YYYY-MM-DD}` | UTC day | `DAILY_CLAUDE_CALL_CAP` (default **200** if unset or not a positive integer; log a warning) | site-wide | chat (1 per request), job (1 per tool round) |

Hourly limits are site-wide on purpose: there is one lead, and a re-login
must not reset them.

### 2.7 Session cookie

Set by login, verified by `_shared/auth.ts` (`verifySession(req)` returns
`{ sid, exp }` or `null`). Details in ADR 004.

| Item | Value |
| --- | --- |
| Name | `__Secure-hl_session` (the `__Host-` prefix needs `Path=/`, which conflicts with `Path=/api`) |
| Value | `v1.{sid}.{exp}.{sig}` |
| `sid` | 32 random bytes from `crypto.randomBytes`, base64url without padding (43 chars, no `/` or `.`) |
| `exp` | Unix seconds, `now + 28800` |
| `sig` | base64url(HMAC-SHA256(`SESSION_SECRET`, `"v1." + sid + "." + exp`)) |
| Flags | `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800` |
| Verify | exactly 4 parts, `v1`, `sid` matches `^[A-Za-z0-9_-]{43}$`, `timingSafeEqual` on the signature bytes (length checked first), `now < exp`, `exp - now <= 28800` |

The `sid` is the namespace for every Blobs key a session owns.

---

## 3. `GET /api/words` (public)

Datamuse proxy. Owner: Lex. No auth, no cookies read or set.

**Query parameters** (allow-list; anything else gives `400`):

| Param | Rule |
| --- | --- |
| `rel_rhy`, `rel_nry`, `sl`, `ml` | 1–64 chars, `^[a-z' -]+$` after lowercasing |
| `sp` | 1–64 chars, `^[a-z'*? -]+$` after lowercasing (wildcards for the suffix fallback, e.g. `sp=*art`) |
| `topics` | 1–5 comma-separated words, each `^[a-z' -]{1,32}$`, total ≤ 200 chars. More than 5 gives `400` (the client trims to 5 and shows the inline message, A3) |
| `md` | `^[dfprs]{1,5}$`, no repeated letters |
| `max` | integer 1–1000. **Values over 100 are capped to 100** (A2). 0, negative or non-integer gives `400` |
| `qe` | one of `sp`, `ml`, `sl`, `rel_rhy`, `rel_nry`, and that parameter must be present |

Also:
- At least one of `rel_rhy`, `rel_nry`, `sl`, `sp`, `ml` is required.
- Each parameter appears at most once.
- Raw query string ≤ 512 chars.
- The client (`public/src/lib/datamuse.js`) builds parameters lowercased and
  in the order of the table above, so equal queries share one CDN cache entry.

**Upstream:** the function rebuilds the URL from validated parameters only
(`https://api.datamuse.com/words?...`), with an 8 s `AbortSignal.timeout`. If
`DATAMUSE_API_KEY` is set, it's attached the way Datamuse documents when the
key is issued. **Don't guess the format** (doc 01). Unset key: the request
goes out without one (works until Feb 1, 2027).

**200 response:** the Datamuse array, parsed and re-serialized (non-arrays
count as upstream errors).

```json
[
  { "word": "part", "score": 23055, "numSyllables": 1, "tags": ["n", "v", "f:382.256420"] }
]
```

| Header | Value |
| --- | --- |
| `Cache-Control` | `public, max-age=86400` |
| `Netlify-CDN-Cache-Control` | `public, max-age=86400` |
| `Netlify-Vary` | `query` (cache key includes the full query string; explicit so it doesn't depend on defaults) |

An empty array `[]` is a valid, cacheable `200`. The client then runs the
`sl=` + `sp=*suffix` fallback (A1).

**Errors** (all `Cache-Control: no-store`):

| Status | `error` | When |
| --- | --- | --- |
| 400 | `bad_request` | Unknown, duplicate or invalid parameter, or no constraint parameter |
| 405 | `method_not_allowed` | Not GET |
| 429 | (Netlify) | Over 120/min/IP |
| 502 | `upstream_error` | Upstream non-2xx, invalid JSON or non-array |
| 504 | `upstream_timeout` | Upstream took over 8 s |

**Service worker (A8):** stale-while-revalidate, runtime cache of about 200
entries. Every other `/api/*` path is network-only and never cached.

---

## 4. Auth

### 4.1 `POST /api/auth/login`

Owner: Ivy. Body cap **1 KB**.

Request:
```json
{ "password": "string, 1-256 chars" }
```

Steps after §2.5 steps 1 and 3 to 6:
1. `ipKey = base64url(HMAC-SHA256(SESSION_SECRET, "lockout:" + context.ip))`. Raw IPs are never stored.
2. Read `auth-lockout` / `ip/{ipKey}` (strong). If `lockedUntil > now`, return `429 locked_out` with `Retry-After`. **Don't verify the password while locked out.**
3. Verify against `CONSOLE_PASSWORD_HASH` (`scrypt$<saltHex>$<hashHex>`) with `crypto.scrypt` and `timingSafeEqual`.
4. Failure: increment the record (§7). On the 10th failure within 15 min, set `lockedUntil = now + 15 min`. Return `401 unauthorized`.
5. Success: delete the lockout record, create a session (§2.7), return 200.

200 response:
```json
{ "authenticated": true, "expiresAt": "2026-12-16T22:03:00.000Z" }
```
Header: `Set-Cookie: __Secure-hl_session=v1....; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`

Errors: `400`, `401 unauthorized` (UI message: "That password didn't work."),
`403 forbidden_origin`, `405`, `413`, `415`, `429 locked_out`, `429` (Netlify,
5/min/IP), `503 not_configured`.

The `Origin` check applies to login too, to block login CSRF.

### 4.2 `POST /api/auth/logout`

No session required, and calling it twice is fine. Body: `{}` (cap 1 KB).
Origin and Content-Type checks apply.

**204**, no body, with
`Set-Cookie: __Secure-hl_session=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0`.

Errors: `403 forbidden_origin`, `405`, `413`, `415`, `429` (Netlify, 30/min/IP).

Logout clears the cookie only. Sessions are stateless, so a copied cookie
stays valid until `exp`. Rotating `SESSION_SECRET` plus a redeploy revokes
every session (ADR 004).

### 4.3 `GET /api/auth/session`

The console calls this on load to choose between the lock screen and the
agent list.

200:
```json
{ "authenticated": true, "expiresAt": "2026-12-16T22:03:00.000Z" }
```
Errors: `401 unauthorized`, `405`, `429` (Netlify, 60/min/IP).

---

## 5. Agents

### 5.1 `GET /api/agents`

Reads the server-only bundle `netlify/functions/_shared/agents.generated.json`
(imported statically, so the bundler includes it) and returns **public
fields only**. `systemPrompt` is never in any response.

200:
```json
{
  "agents": [
    {
      "name": "software-architect",
      "description": "System design, API contracts, ADRs, platform limits.",
      "model": "claude-opus-5-5",
      "modelAlias": "opus",
      "personality": "Ada is methodical, slightly paranoid in a useful way..."
    }
  ]
}
```
Sorted by `name`. Errors: `401`, `405`, `429` (Netlify, 60/min/IP).

`public/agents.json` (B2) holds the same public fields and is a static file,
so it's world-readable by design. It contains nothing secret.

`agents.generated.json` shape (produced by `scripts/build-agents.mjs`, which
reads no env vars):
```json
{ "agents": [ { "name": "...", "description": "...", "model": "claude-opus-5-5",
  "modelAlias": "opus", "personality": "...", "systemPrompt": "..." } ] }
```
Model map: `opus → claude-opus-5-5`, `sonnet → claude-sonnet-5-5`,
`haiku → claude-haiku-5-5`, `inherit` or missing → `claude-opus-5-5`. Any
other value fails the build.

### 5.2 `POST /api/agents/chat` (streaming)

Owner: Ivy. Body cap **400 KB**.

Request:
```json
{
  "agent": "software-architect",
  "messages": [
    { "role": "user", "content": "How should job polling work?" },
    { "role": "assistant", "content": "..." },
    { "role": "user", "content": "And retries?" }
  ],
  "effort": "low"
}
```

| Field | Rule |
| --- | --- |
| `agent` | Agent slug that exists in `agents.generated.json`, else `404 not_found` |
| `messages` | 1–40 items (**20 turns**, one turn = user + assistant). Roles alternate, starting and ending with `user`. `content` is a string of 1–8192 bytes UTF-8. Over 40 items gives `400`; the client trims the oldest pairs |
| `effort` | Optional, `"low"` (default) or `"medium"` |

Server behaviour:
- Check and increment `chat/{sid}` (20/min) and `claude-calls/{today}`
  **before** calling Claude. Over the cap: `429 rate_limited` or
  `429 daily_cap_reached`.
- `system` is the agent's `systemPrompt` and nothing else. User text never
  goes into `system`.
- `client.messages.stream({ model: agent.model, max_tokens, system, messages, thinking: { type: "adaptive" }, output_config: { effort } })`,
  plus the server-side refusal fallback beta on Opus 5.5 and Sonnet 5.5
  (doc 04 §2). No prefill, no forced `tool_choice`, no tools in chat.
- `max_tokens` is sized so a turn finishes in about 50 s (start at 8000 and
  tune). The upstream call is aborted at 50 s.

**Errors before the stream starts** are normal JSON responses: `400`, `401`,
`403 forbidden_origin`, `404 not_found`, `405`, `413`, `415`,
`429 rate_limited`, `429 daily_cap_reached`, `429` (Netlify, 20/min/IP),
`502 upstream_error`, `503 not_configured`.

**200 stream.** Headers: `Content-Type: text/event-stream; charset=utf-8`,
`Cache-Control: no-store`. Each event is `event: <name>\ndata: <json>\n\n`.
The client reads it with `fetch` and a stream reader, because `EventSource`
can't POST.

| Event | `data` | Notes |
| --- | --- | --- |
| `start` | `{ "agent": "software-architect", "model": "claude-opus-5-5" }` | Sent once, first |
| `delta` | `{ "text": "..." }` | One per `text_delta`. Thinking content is never relayed |
| `done` | `{ "stopReason": "end_turn" }` | Sent once, last, on a normal finish |
| `error` | `{ "error": "upstream_error" }` | Sent once, last, if the upstream fails after `start`. Also `"upstream_timeout"` |

`stopReason` values and what the UI does:

| `stopReason` | UI |
| --- | --- |
| `end_turn`, `stop_sequence` | Finished. The live region announces "Reply finished" once |
| `max_tokens`, `pause_turn`, `server_time_limit` | Show **Continue**, which sends the history plus a new user message "Continue" (no prefill) |
| `refusal` | Polite message: "This agent can't help with that request." |
| anything else | Generic "Something went wrong" with Retry |

If the stream ends **without** `done` or `error` (the platform cut it at
60 s, or the network dropped), treat it as `server_time_limit`.

The server keeps no chat log (doc 04 §2). History lives in `sessionStorage`.
The client can edit its own "assistant" messages, which only affects its own
session.

---

## 6. Jobs and proposals

Overview (ADR 003):

```
client                     jobs-start (sync)            agent-job-background            Blobs
  | POST /api/jobs {jobId..} |                             |                               |
  |------------------------->| validate, limits            |                               |
  |                          | setJSON jobs {sid}/{id} queued ----------------------------->|
  |                          | setJSON jobs {sid}/active -------------------------------->|
  |                          | POST /api/internal/jobs/run (cookie forwarded) -->|          |
  |                          |<---------------------------- 202 (empty) ---------|          |
  |<-- 202 {jobId, queued} --|                             | running, tool loop, log ------>|
  | GET /api/jobs/:id every 2-3 s (strong read) ------------------------------------------->|
  |                                                        | proposal -> proposals {sid}/{id}|
  |                                                        | done {proposalId} ------------>|
  | GET /api/proposals/:id   -> diff + nonce                                                |
  | POST /api/proposals/:id/approve {nonce} -> one commit on main (ADR 001)                 |
```

**Proposal ID = job ID.** A job produces at most one proposal, which makes the
idempotency check one strong read.

### 6.1 `POST /api/jobs` (sync starter)

Owner: Ivy. Body cap **200 KB**.

Request:
```json
{
  "jobId": "3f1c2a9e-7b4d-4c1e-9a2b-0d5e6f7a8b9c",
  "agent": "mobile-pwa-engineer",
  "task": "Add a 'Clear search' button to the rhyme finder.",
  "history": [ { "role": "user", "content": "..." }, { "role": "assistant", "content": "..." } ]
}
```

| Field | Rule |
| --- | --- |
| `jobId` | Client-generated with `crypto.randomUUID()`. UUID v4 format (§2.1), else `400` |
| `agent` | Existing agent slug, else `404 not_found` |
| `task` | 1–8192 bytes UTF-8 |
| `history` | Optional chat context, 0–20 items, same item rules as chat. Roles alternate |

Steps after §2.5 steps 1 to 6:
1. `requestHash = sha256(canonical JSON of {agent, task, history})`.
2. Read `jobs` / `{sid}/{jobId}`. If it exists: same `requestHash` gives
   **200** with the current status (a replay; nothing restarts), different
   hash gives `409 job_id_reused`.
3. Read `jobs` / `{sid}/active`. If that job's effective status (§6.3) is
   `queued` or `running`, return `409 job_running` with `activeJobId`.
4. Check `claude-calls/{today}` < cap (no increment; the job counts each
   round). Else `429 daily_cap_reached`.
5. Check and increment `hourly/jobs-start`. Else `429 rate_limited` with `Retry-After`.
6. Write the job record (`status: "queued"`, §7) and `{sid}/active = { jobId }`.
7. `fetch(process.env.URL + "/api/internal/jobs/run", { method: "POST", headers: { Cookie, Origin: process.env.URL, "Content-Type": "application/json" }, body: JSON.stringify({ jobId }), signal: AbortSignal.timeout(10000) })`,
   forwarding the caller's cookie unchanged.
8. If it doesn't return `202`, set the job to `error` / `start_failed` and
   return `502 upstream_error`.

**202** response:
```json
{ "jobId": "3f1c2a9e-...", "status": "queued", "pollUrl": "/api/jobs/3f1c2a9e-..." }
```
**200** (replay) uses the same shape with the current `status`.

Errors: `400`, `401`, `403 forbidden_origin`, `404`, `405`, `409 job_running`,
`409 job_id_reused`, `413`, `415`, `429 rate_limited`, `429 daily_cap_reached`,
`429` (Netlify, 5/180 s/IP), `502 upstream_error`, `503 not_configured`.

**Client retry rule:** on a network error, re-send the **same** `jobId` and
body. That's safe (step 2).

### 6.2 `POST /api/internal/jobs/run` (background)

Owner: Ivy. Not called by the browser. Netlify returns an empty `202` to the
caller at once; the handler's return value is discarded.

**How Netlify marks it as background:** the documented mechanism is the
`-background` filename suffix, hence `agent-job-background.mts`, with
`config.path = "/api/internal/jobs/run"`. **Unverified for the current
Functions API:** Ivy confirms against the Background Functions doc. If a
`config` flag is documented instead, use it. The contract doesn't change.

Request: `{ "jobId": "<uuid>" }`, with the forwarded cookie and `Origin`.

The endpoint is publicly reachable, so it trusts nothing:
1. Verify the session cookie, `Origin` and the `jobId` format. If anything fails,
   log and return (nothing to write to).
2. Read `jobs` / `{sid}/{jobId}` (strong). Missing: return. The queued record
   written by `jobs-start` is the capability to run. Without it nothing runs.
3. **Idempotency:** if `status` is `done`, `error`, `timeout` or `cancelled`,
   return. If `proposals` / `{sid}/{jobId}` exists, set `done` and return.
   If `status` is `running` and `updatedAt` is under 60 s old, another
   invocation is live: return.
4. `attempt += 1`. If `attempt > 3`, set `error` / `too_many_attempts` and return.
   Set `status: "running"`, `startedAt` (first attempt only), `updatedAt`.
   Each attempt restarts the tool loop from scratch and logs "Retry N".
5. Read `main`'s SHA once. That's `baseSha` for every read and the proposal.
6. Tool loop (manual, `while stop_reason === "tool_use"`), at most **15 rounds**.
   Before each round:
   - if `jobs` / `{sid}/{jobId}/cancel` exists, set `cancelled` and stop;
   - if elapsed > **13 min**, set `timeout` with `notes` (partial summary, ≤ 4 KB) and stop;
   - check and increment `claude-calls/{today}`. Over the cap: `error` / `daily_cap_reached`.
   After each round, append to `log` and write the record (`updatedAt`, `rounds`).
7. `propose_change` input is validated (§6.6). On failure the tool result is
   `is_error: true` with the violations, so the model can fix it in the next
   round. On success, write the proposal (§7), set `done` with `proposalId`,
   and stop.
8. If the model finishes without `propose_change`, set `done` with
   `proposalId: null` and `answer` (its final text, ≤ 4 KB).
9. **Every error is caught** and written as `status: "error"` with a code
   (`upstream_error`, `upstream_timeout`, `internal_error`). The handler then
   returns normally, so Netlify does **not** retry it. Only crashes and hard
   kills cause Netlify's 1 min and 2 min retries, and step 3 makes those safe.

Claude call per round: `client.messages.stream(...).finalMessage()`, effort
`high`, `tool_choice: { type: "auto" }`, tools with `strict: true`, an
`AbortSignal` set to the remaining budget (never past 14 min elapsed). Check
`stop_reason` before reading `content`. `refusal` gives `error` / `refusal`.

Tools (enforced in `_shared/allowlist.ts`, reads through the GitHub contents
API at `ref=baseSha`):

| Tool | Guard |
| --- | --- |
| `read_file(path)` | Normalized path (§6.6 rules 1–3). Read deny list: `(^\|/)\.env`, `^\.git/`, `^node_modules/`, `agents\.generated\.json$`. File ≤ 200 KB, text only. At most 10 tool calls per round |
| `list_files(dir)` | Same deny list. At most 500 entries returned |
| `propose_change({summary, files})` | Write allow-list, caps and schema (§6.6) |

### 6.3 `GET /api/jobs/:id`

Owner: Ivy. Reads `jobs` / `{sid}/{id}` with **strong** consistency. Another
session's job, a missing job or a malformed ID all return `404 not_found`.

**Effective status** (`_shared/jobs.ts`, `effectiveStatus(record, now)`; the
GET doesn't write anything):
- `queued` with `updatedAt` older than **2 min** is reported as `error` / `start_failed`.
- `running` with `updatedAt` older than **17 min** (longer than one
  invocation can go without writing, plus the retry delay) is reported as
  `timeout` / `stale`.
- The same function decides "active" for §6.1 step 3.

200:
```json
{
  "jobId": "3f1c2a9e-...",
  "agent": "mobile-pwa-engineer",
  "status": "running",
  "createdAt": "2026-12-16T14:00:00.000Z",
  "updatedAt": "2026-12-16T14:01:10.000Z",
  "attempt": 1,
  "rounds": 3,
  "log": [ { "at": "2026-12-16T14:00:05.000Z", "kind": "tool", "text": "read_file public/index.html" } ],
  "proposalId": null,
  "answer": null,
  "error": null,
  "notes": null
}
```

`status` is one of `queued`, `running`, `done`, `error`, `timeout`, `cancelled`.
`log` keeps the last 100 entries, each `text` ≤ 300 chars, and never contains
file content. `kind` is `status`, `tool` or `note`.

Client: poll every 2–3 s until `done`, `error`, `timeout` or `cancelled`.
Give up after 20 min. On `done` with a `proposalId`, open the proposal.

Errors: `401`, `404`, `405`, `429` (Netlify, 90/min/IP).

### 6.4 `POST /api/jobs/:id/cancel`

Body: `{}` (cap 1 KB). Origin and Content-Type checks apply.

If the job is terminal: **200** with `{ "jobId": "...", "status": "<current>" }`.
Otherwise write `jobs` / `{sid}/{id}/cancel = { "at": "<iso>" }` and return
**202** with `{ "jobId": "...", "status": "cancelling" }`. The background job
sees the flag before its next round. A separate key is used so the job's own
record writes can't overwrite the request (last write wins, ADR 002).

Errors: `401`, `403 forbidden_origin`, `404`, `405`, `413`, `415`, `429` (Netlify, 20/min/IP).

### 6.5 `GET /api/proposals/:id`

Reads `proposals` / `{sid}/{id}` (strong). The response leaves out file
`content` (the diff is enough to review it), which keeps it small.

200:
```json
{
  "id": "3f1c2a9e-...",
  "jobId": "3f1c2a9e-...",
  "agent": "mobile-pwa-engineer",
  "status": "pending",
  "createdAt": "2026-12-16T14:03:00.000Z",
  "expiresAt": "2026-12-17T14:03:00.000Z",
  "baseSha": "a1b2c3d4e5f6...",
  "summary": "Add a Clear search button to the rhyme finder.",
  "files": [
    { "path": "public/src/app.js", "action": "update", "bytes": 5120, "isNew": false, "allowed": true },
    { "path": "public/src/lib/clear.js", "action": "create", "bytes": 640, "isNew": true, "allowed": true }
  ],
  "totalBytes": 5760,
  "diff": "--- a/public/src/app.js\n+++ b/public/src/app.js\n@@ ...",
  "nonce": "kR3v...43 chars base64url",
  "commitSha": null,
  "commitUrl": null
}
```

- `status`: `pending`, `approving`, `approved`, `rejected` or `invalid`.
- `allowed` is the allow-list result recomputed **at read time**, so the UI
  can highlight denied files (B5). Normally all are `true`, because denied
  proposals are refused at proposal time.
- `isNew` is `true` for `create`. `delete` entries have `bytes: 0`.
- `diff` is a unified diff with 3 lines of context, capped at 512 KB.
- The UI confirm button reads "Approve and commit N files" (B6).

Errors: `401`, `404`, `405`, `429` (Netlify, 60/min/IP).

### 6.6 Proposal validation (shared, `_shared/allowlist.ts`)

Runs **at proposal time** (in the job) **and again at approve time**.

1. Reject any path that contains `\`, `%` (in any form, so no `%2e` tricks), NUL,
   a leading `/`, an empty segment, a `.` or `..` segment, or that is over 200 chars.
2. Normalize with POSIX rules. The result must equal the input; else reject.
3. Deny wins. DENY and ALLOW are exactly as in doc 04 §5.3. Default deny.
4. `files`: 1–10 entries, unique paths. `action` is `create`, `update` or `delete`.
   `content` is required for `create` and `update` and must be absent for `delete`.
5. Sum of `content` bytes (UTF-8) ≤ **102400**. Content must be valid UTF-8
   text with no NUL bytes.
6. At proposal time only: `update` and `delete` paths must exist at `baseSha`,
   and `create` paths must not. (No need to re-check at approve, because
   approve refuses anything not based on the same `baseSha`.)
7. `summary`: 1–500 chars, plain text.
8. The diff must fit in 512 KB, else the proposal is refused (`too_large`)
   and the model is told to split it.

### 6.7 `POST /api/proposals/:id/approve`

Owner: Ivy. Body cap **1 KB**. Commits through the Git Database API (ADR 001, D4).

Request:
```json
{ "nonce": "kR3v...the value from GET /api/proposals/:id" }
```

Steps after §2.5 steps 1 to 6 (the budget is 45 s overall; each GitHub call
has a 10 s timeout):
1. Check and increment `hourly/approve`. Else `429 rate_limited`.
2. Read the proposal (strong). Missing gives `404`.
3. Nonce: `timingSafeEqual` (length checked first). Else `403 invalid_nonce`.
4. Status:
   - `approved`: return **200** with the stored `commitSha` (a double click is harmless).
   - `rejected` or `invalid`: `409 not_pending`.
   - `approving` with `updatedAt` under 60 s old: `409 in_progress`.
   - `approving` that is older (a crashed attempt): continue with step 5 as a recovery.
5. `createdAt` older than 24 h: `410 proposal_expired`.
6. Re-validate (§6.6 rules 1–5, 7). A failure sets `invalid` and returns
   `422 policy_violation` with `violations`.
7. Set `status: "approving"`, `updatedAt`.
8. `GET /repos/{repo}/git/ref/heads/main`.
   - If it equals the stored `pendingCommitSha` (recovery after a crash
     that happened after the ref moved): set `approved` and return 200.
   - If it isn't `baseSha`: set back to `pending`, return `409 main_moved`.
9. `GET /git/commits/{baseSha}` to get its tree SHA.
10. `POST /git/blobs` per `create` or `update` file (`encoding: "utf-8"`).
11. `POST /git/trees` with `base_tree` = that tree. Entries are mode
    `100644`, type `blob`. A `delete` entry is `sha: null`.
12. `POST /git/commits` with `parents: [baseSha]` and the message below. Save
    `pendingCommitSha` on the proposal **before** step 13.
13. `PATCH /git/refs/heads/main` with `{ "sha": "<new>", "force": false }`. If
    GitHub answers `422` (not a fast-forward, because `main` moved during the
    approve), set back to `pending` and return `409 main_moved`. **Never force.**
14. Set `approved`, `commitSha`, `commitUrl`, `decidedAt`. Return 200.

If GitHub fails or the budget runs out **before** step 13, set the status
back to `pending` and return `502 upstream_error` or `504 upstream_timeout`.
GitHub `401` or `403` (expired token) logs "GITHUB_TOKEN rejected" and
returns `502 upstream_error`. Renewing the token is a lead task.

Commit message:
```
console: <summary, first line, at most 72 chars>

Proposed-by: <agent>
Approved-in: Hookline Agent Console
Proposal: <id>
```

GitHub request headers: `Authorization: Bearer $GITHUB_TOKEN`,
`Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`,
`User-Agent: hookline-console`. `GITHUB_REPO` must match
`^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$`, else `503 not_configured`.

200:
```json
{
  "id": "3f1c2a9e-...",
  "status": "approved",
  "commitSha": "9f8e7d...",
  "commitUrl": "https://github.com/<GITHUB_REPO>/commit/9f8e7d..."
}
```
The UI then shows "Deploying" with the commit link and a "refresh when
ready" hint (B7). Netlify builds the push to `main` itself.

Errors: `400`, `401`, `403 forbidden_origin`, `403 invalid_nonce`, `404`, `405`,
`409 main_moved`, `409 not_pending`, `409 in_progress`, `410 proposal_expired`,
`413`, `415`, `422 policy_violation`, `429 rate_limited`, `429` (Netlify, 5/min/IP),
`502 upstream_error`, `503 not_configured`, `504 upstream_timeout`.

### 6.8 `POST /api/proposals/:id/reject`

Request: `{ "nonce": "..." }` (cap 1 KB). Makes **no GitHub call**.

- `pending`: set `rejected` and `decidedAt`, return 200.
- `rejected`: 200 (idempotent).
- `approving` or `approved`: `409 not_pending`.

200: `{ "id": "...", "status": "rejected" }`

Errors: `400`, `401`, `403 forbidden_origin`, `403 invalid_nonce`, `404`, `405`,
`409 not_pending`, `413`, `415`, `429` (Netlify, 20/min/IP).

---

## 7. Netlify Blobs: stores, keys and records

All stores are **site-wide** (`getStore`, not `getDeployStore`), because an
Approve triggers a new deploy while jobs and proposals must survive it. All
are opened with `{ consistency: "strong" }` through `_shared/stores.ts`
(ADR 002). Keys are never raw client input. `sid` comes from the verified
cookie, and IDs pass the UUID check first.

| Store | Key | Record | Written by | Expiry |
| --- | --- | --- | --- | --- |
| `jobs` | `{sid}/{jobId}` | Job record (below) | jobs-start, agent-job-background | 24 h |
| `jobs` | `{sid}/active` | `{ "jobId": "<uuid>" }` | jobs-start | overwritten by the next job |
| `jobs` | `{sid}/{jobId}/cancel` | `{ "at": "<iso>" }` | job-cancel | 24 h |
| `proposals` | `{sid}/{id}` (id = jobId) | Proposal record (below) | agent-job-background, approve, reject | 24 h for pending; 7 days after a decision |
| `ratelimit` | see §2.6 | `{ "windowStart": <ms>, "count": <n> }` | chat, jobs-start, approve, job | 2 days |
| `auth-lockout` | `ip/{ipKey}` | `{ "failures": <n>, "firstFailureAt": <ms>, "lockedUntil": <ms or null> }` | auth-login | 1 day |

Lockout counting: if `now - firstFailureAt > 15 min`, restart with
`failures: 1`. At `failures >= 10`, set `lockedUntil = now + 15 min`.

**Job record** (`v: 1`):
```json
{
  "v": 1, "jobId": "uuid", "agent": "slug", "status": "queued",
  "requestHash": "sha256 hex",
  "request": { "agent": "slug", "task": "...", "history": [] },
  "attempt": 0, "rounds": 0,
  "createdAt": "iso", "updatedAt": "iso", "startedAt": null, "finishedAt": null,
  "log": [], "proposalId": null, "answer": null, "error": null, "notes": null
}
```
`request` is stored so the background function can read its input. It holds
user text only. Max record size about 64 KB (the log is capped).

**Proposal record** (`v: 1`):
```json
{
  "v": 1, "id": "uuid", "jobId": "uuid", "agent": "slug", "status": "pending",
  "createdAt": "iso", "updatedAt": "iso", "decidedAt": null,
  "baseSha": "40 hex", "summary": "...",
  "files": [ { "path": "...", "action": "update", "content": "...", "bytes": 0, "isNew": false } ],
  "totalBytes": 0, "diff": "...", "nonce": "32 random bytes base64url",
  "pendingCommitSha": null, "commitSha": null, "commitUrl": null
}
```

**Never stored in Blobs:** secrets, env values, cookies, raw IPs, chat logs.

**Expiry enforcement:** readers enforce expiry themselves (approve refuses
anything over 24 h, and the job status logic marks stale jobs), so
correctness doesn't depend on deleting old data. Deleting is housekeeping:
`cleanup-scheduled.mts` (`schedule: "@daily"`, 30 s limit) lists each store
and deletes records past the expiry above. It's optional for release 1.

---

## 8. Environment variables per function

Read only through `process.env`, only in functions. **Build scripts read none
of the secrets** (D5).

| Variable | Read by |
| --- | --- |
| `DATAMUSE_API_KEY` (optional) | words |
| `CONSOLE_PASSWORD_HASH` | auth-login |
| `SESSION_SECRET` | every function with a session check, and auth-login (lockout key) |
| `ANTHROPIC_API_KEY` | agent-chat, agent-job-background |
| `DAILY_CLAUDE_CALL_CAP` | agent-chat, jobs-start, agent-job-background |
| `GITHUB_TOKEN`, `GITHUB_REPO` | agent-job-background (reads), proposal-approve |
| `URL` (Netlify, read-only) | Origin checks, and jobs-start (self-call) |

---

## 9. Module layout

**Server, `netlify/functions/_shared/`** (Ivy, except where noted):

| Module | Exports |
| --- | --- |
| `http.ts` | `json`, `error`, `readJsonBody(req, maxBytes)`, `requirePost(req)` (method, Origin, Content-Type) |
| `auth.ts` | `createSession`, `verifySession`, `sessionCookie`, `clearCookie`, `verifyPassword` (scrypt plus `timingSafeEqual`) |
| `stores.ts` | `jobsStore()`, `proposalsStore()`, `rateStore()`, `lockoutStore()`, all strong |
| `ratelimit.ts` | `hit(key, windowMs, limit)` returns `{ ok, retryAfter }`, and `claudeCallCap()` |
| `ids.ts` | `isUuidV4`, `isAgentSlug` |
| `jobs.ts` | Job record types, `effectiveStatus`, `appendLog` |
| `allowlist.ts` | `normalizePath`, `canWrite`, `canRead`, `validateProposal` (§6.6) |
| `github.ts` | `getMainSha`, `readFile`, `listFiles`, `commitFiles` (§6.7 steps 8 to 13) |
| `anthropic.ts` | Client factory, model map, stream helpers |
| `agents.ts` + `agents.generated.json` | `getAgent(slug)`, `publicAgents()` |

`words.mts` keeps its query validator in its own exported function so it can
be unit-tested (Lex).

**Browser, `public/src/lib/`:** `api.js` (shared `fetch` wrapper: same-origin,
JSON, maps the §2.4 codes to user messages, treats any `429` as rate limited),
`datamuse.js` (Lex, builds the canonical `/api/words` query). The console has
its own client in `public/src/console/` (Ivy) that uses `api.js` and adds
the SSE reader and polling.

---

## 10. Test hooks (for Pia)

Each row is a function test that calls the default export with
`new Request(...)` and a stub context, with `fetch` and Blobs mocked.

- words: unknown parameter gives 400; `max=500` sends `max=100` upstream; upstream 500 gives 502 with no upstream text; 200 has both cache headers.
- login: wrong password gives 401; the 6th request in a minute is Netlify's job (test the lockout instead); 10 failures give `429 locked_out` and the 11th attempt doesn't call scrypt; no `Origin` gives 403.
- session: tampered signature, expired `exp`, or `exp` over 8 h ahead gives 401.
- jobs-start: same `jobId` and body gives 200 replay with no second self-call; different body gives 409; an active job gives 409 `job_running`; a self-call failure gives 502 and the job is set to `error`.
- background: a terminal record or an existing proposal means no Claude call; `attempt > 3` gives error; a cancel flag stops before the next round.
- approve: `main` moved gives 409 and no blob/tree/commit calls; a PATCH 422 gives 409; a denied path gives 422 and status `invalid`; an approved proposal gives 200 with no GitHub calls; exactly one tree and one commit for N files; `force: false`.
- reject: no `fetch` calls at all.
