---
name: software-architecture
description: "Hookline's system design: static site plus Netlify Functions, module boundaries, API contracts, ADRs, and platform limits. Use when a change crosses modules, adds an endpoint, or might break a limit."
user-invocable: false
---
# Software architecture (Hookline)

Source of truth: `docs/03-architecture.md` and `docs/decisions.md`.

## Invariants (D1)
- Static front end in `public/`, server code only in `netlify/functions/`, and no other servers.
- The browser calls only same-origin `/api/*`. The CSP sets `connect-src 'self'`.
- State: songs live on the device. Server state lives in Netlify Blobs (jobs, proposals, rate-limit counters).

## Limits to design within
Synchronous and streaming functions: 60 s. Background functions: 15 min, no response body, retried after 1 and 2 minutes. Payload: 6 MB. Blobs: eventual consistency by default; use `consistency: "strong"` for job status.

## Contracts
Every endpoint has an entry in `docs/api.md`: method, path, auth required (yes/no), request JSON, response JSON, error codes, rate limit. Change the contract before the code.

## ADRs
For any decision that's costly to reverse, add `docs/adr/NNN-title.md`: Context, Decision, Consequences, Alternatives. Link it from `docs/decisions.md` if the lead made the call.

## Review checklist
Does it add a server? (Reject.) Can a request exceed 60 s? (Move it to a background job.) Is any new secret involved? (Env var, functions only.) Could the browser reach a third party? (Route it through `/api`.)
