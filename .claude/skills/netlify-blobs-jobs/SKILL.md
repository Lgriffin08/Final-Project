---
name: netlify-blobs-jobs
description: "Using Netlify Blobs for Hookline job state, proposals and counters, and running long agent jobs as idempotent background functions with polling. Use when storing server state or building async work."
user-invocable: false
---
# Netlify Blobs and async jobs

```ts
import { getStore } from "@netlify/blobs";
const jobs = getStore({ name: "jobs", consistency: "strong" });
await jobs.setJSON(key, { status: "running", attempt: 1, log: [] });
const job = await jobs.get(key, { type: "json" });
```

- Stores: `jobs`, `proposals`, `ratelimit`, `auth-lockout`. Store names can't contain `/` or `:` and are at most 64 bytes. Keys are at most 600 bytes and can't start with `/`. Metadata is at most 2 KB.
- Consistency: eventual by default (up to 60 s stale). **Use strong** for anything a user polls or that guards security (lockouts, proposal status).
- Last write wins. There are no transactions, so counters are approximate. Fine for backstop rate limits, not for money.
- **Key scoping:** never use raw client input as a key. Use the form `{sessionId}/{uuid}`, with the UUID format checked.

## Background job pattern
1. The client generates a UUID and calls `POST /api/jobs` (background function, returns 202).
2. The job writes `running` and checks for an existing result first (retries happen after 1 and 2 min), which makes it idempotent.
3. After each step it appends progress. It stops at about 13 min with `timeout` plus partial notes.
4. The client polls `GET /api/jobs/:id` every 2–3 s until `done`, `error` or `timeout`.
5. Delete or expire stale jobs and proposals (older than 24 h). Only deploy-specific stores are deleted automatically.
