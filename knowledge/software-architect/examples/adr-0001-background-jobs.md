# ADR 0001: Run agent proposal jobs as background functions

- Status: Accepted (example)
- Date: 2026-12-16

## Context
A proposal needs several Claude turns plus file reads and can take minutes. Synchronous functions stop at 60 s. Background functions run up to 15 min, return `202` with no body, and retry on failure.

## Decision
`POST /api/jobs` (sync) validates the request, writes `{status:"queued"}` to the `jobs` store (strong consistency) at key `{sessionId}/{jobId}`, then calls `jobs-run-background`. The UI polls `GET /api/jobs/{jobId}` every 2 s until `done` or `error`.

## Consequences
- Background retries mean the worker must be idempotent: it checks the job status first and skips finished jobs.
- Polling costs requests. Cap it at 15 min and back off.
- Blobs must use `consistency: "strong"` or a poll may read stale state.

## Alternatives rejected
- Streaming one long sync request: still capped at 60 s.
- An external queue/server: breaks D1 (no other servers).
