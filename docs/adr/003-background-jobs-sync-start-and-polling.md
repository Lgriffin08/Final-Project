# ADR 003: Code proposals run as background jobs, started by a sync endpoint and tracked by polling

- Status: accepted
- Date: 2026-12-16
- Deciders: software-architect (Ada). Within D1 (Netlify only) and D5 (Free plan, which includes background functions).
- Contract: [api.md §6.1–6.4](../api.md#6-jobs-and-proposals)
- Changes doc 03: `POST /api/jobs` is now synchronous, and the background function moves to `/api/internal/jobs/run`.

## Context

A code proposal takes several Claude tool rounds at `high` effort. That can
run for minutes, far past the 60 s sync and streaming limit. Netlify
background functions run for up to 15 min, but:

- the caller **always** gets an empty `202`, so the function can't return
  a job ID, `401`, `400`, `409 job_running` or `429`;
- they can't stream;
- on an unhandled error Netlify **retries after 1 min and again after 2 min**,
  so the job can run more than once.

If the browser called the background function directly, every validation
failure would be invisible. The client would poll a job that never exists.

## Decision

Three parts:

1. **`POST /api/jobs` (sync, `jobs-start.mts`)** does everything that needs a
   real status code: session, Origin, schema, the client-generated UUID, the
   replay check (same `jobId` and body gives 200; a different body gives 409),
   one active job per session, the daily cap and the hourly limit. Then it
   writes a `queued` record and calls the background function on the same
   site, forwarding the caller's cookie. It returns `202 { jobId, status: "queued" }`.
2. **`POST /api/internal/jobs/run` (background, `agent-job-background.mts`)**
   re-verifies the cookie and runs only if a `queued` or retryable record
   exists for `{sid}/{jobId}`. That record is the capability to run. It is
   idempotent: terminal records, existing proposals and a live `running`
   record (updated in the last 60 s) all exit early. It allows at most 3
   attempts. It **catches every error** and writes `status: "error"`, so
   Netlify retries happen only after crashes or hard kills. It stops by 13 min
   (`timeout`, with notes) or 15 rounds, and checks a separate cancel key
   before each round.
3. **`GET /api/jobs/:id` (sync)** is a strong-consistency read, polled every
   2–3 s. It derives an effective status without writing: `queued` older than
   2 min becomes `error/start_failed`, and `running` not updated for 17 min
   becomes `timeout/stale`. That way dead jobs end instead of hanging forever.

## Consequences

- Every failure the user can fix gets a proper status code before any
  Claude spend.
- One extra function, and one server-to-server `fetch` to `process.env.URL`.
  On a deploy preview that URL points at production, so the self-call would
  run on the production deploy. D4 doesn't use previews; revisit if that
  changes.
- The background endpoint is publicly reachable at its path. Without a valid
  cookie **and** a matching queued record it does nothing, and re-triggering a
  real job is a no-op because of the idempotency checks.
- Job and proposal share one ID, so "does a proposal already exist?" is a
  single strong read.
- Progress is coarse (one update per tool round). That's fine for a progress
  log; it isn't a token stream.
- Retries restart the tool loop from scratch. That's simpler than saving and
  resuming a Claude conversation, and costs at most two extra runs, which the
  daily cap bounds.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Browser calls the background function directly (the doc 03 sketch) | Validation, auth, conflict and limit errors are invisible behind the forced empty `202` |
| Run the whole proposal in a 60 s streaming function | Multi-round, high-effort tool loops don't fit in 60 s |
| Chain several short sync calls driven by the client | The client becomes the scheduler. Closing the tab mid-way leaves half a job, and it's harder to make idempotent |
| Anthropic Managed Agents (hosted loop) | Beta dependency with its own sandbox. Hookline's jobs are small (doc 04 §6). Revisit if jobs often time out |
| An external queue or worker | Breaks D1 |
| Server-Sent Events from the background function | Background functions can't stream |
