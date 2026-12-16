# ADR 002: Netlify Blobs with strong consistency, session-scoped keys and site-wide stores

- Status: accepted
- Date: 2026-12-16
- Deciders: software-architect (Ada). Follows D1 (state lives in Netlify Blobs, no database).
- Contract: [api.md §7](../api.md#7-netlify-blobs-stores-keys-and-records)

## Context

D1 allows no database, so all server state goes in Netlify Blobs: job
status, proposals, rate-limit counters and login lockouts. Blobs is
**eventually consistent by default**, so a read can be up to 60 s stale.
It's last-write-wins, with no transactions or compare-and-swap.

Stale reads would break Hookline in visible and unsafe ways:
- The poller would see `queued` for up to a minute after the job finished.
- A lockout could be missed, letting more password guesses through.
- Approve could read `pending` after a reject or approve had already happened.

Also, an Approve triggers a **new deploy** while jobs and proposals are in
flight. Deploy-scoped stores would lose them.

## Decision

1. **Every store is opened with `consistency: "strong"`**, through one helper
   (`_shared/stores.ts`). There are no per-call exceptions, so nobody has to
   remember which reads matter.
2. **Site-wide stores** (`getStore`), never `getDeployStore`. Stores: `jobs`,
   `proposals`, `ratelimit`, `auth-lockout`.
3. **Keys are never raw client input.** Session data is keyed
   `{sid}/{uuid}`, where `sid` comes from the verified, HMAC-signed cookie and
   the UUID has passed a strict v4 check. Another session's key returns the
   same `404` as a missing one. The lockout key is an HMAC of the IP, so raw
   IPs aren't stored.
4. **Last write wins is designed around, not fought:**
   - A cancel request goes in its own key (`{sid}/{id}/cancel`), so the job's
     frequent record writes can't erase it.
   - Counters (rate limits, daily Claude cap, lockout) are documented as
     approximate.
   - Approve relies on GitHub's non-force ref update as the real guard
     against double commits (ADR 001). The `approving` status is only a
     courtesy lock.
5. **Readers enforce expiry** (24 h proposals, stale-job rules). Deleting old
   data is housekeeping (an optional daily scheduled function), not something
   correctness depends on.

## Consequences

- Strong reads may be slower than eventual ones. The volume is tiny (one
  lead, polling every 2–3 s), so this doesn't matter.
- Counters can over-admit slightly under concurrent requests. That's
  acceptable for backstop rate limits and the spend cap, and they aren't
  used for anything that needs exact counts.
- "One active job per session" is approximate. Two simultaneous starts could
  both pass. The site-wide limit of 5 jobs per hour and the daily cap bound
  the damage.
- Data outlives deploys, so record shapes carry `v: 1`. A future change must
  read old versions or ignore them safely.
- `netlify dev` uses a local sandboxed store, so tests and local runs never
  touch production data.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Eventual consistency, with strong reads only "where needed" | Easy to get wrong per call. The cost saving is irrelevant at this volume |
| Deploy-scoped stores | Lost on every deploy, and Approve causes deploys |
| An external database or KV service (with transactions) | Breaks D1 and adds an account and a secret. If it's ever needed, it goes to the lead |
| Raw client IDs as keys | Cross-session reads and key injection. Rejected |
