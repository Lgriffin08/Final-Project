# ADR 004: Stateless, HMAC-signed session cookie for the Agent Console

> **Superseded by [ADR 005](005-supabase-auth-replaces-console-password.md)** (2026-12-16).
> Supabase Auth accounts with a bearer token and a per-request role check
> replace the shared password and this cookie. Kept for history. Don't
> implement it.

- Status: superseded by 005
- Date: 2026-12-16
- Deciders: software-architect (Ada). Implements doc 04 §5.1. Rook should confirm the trade-off below.
- Contract: [api.md §2.7 and §4](../api.md#27-session-cookie)

## Context

The console has one user (the lead) and one password. Every protected
function has to verify the session **before** it does any other work, and
ideally without I/O. D1 rules out a session database, and Blobs reads add
latency and their own failure modes.

## Decision

- Cookie `__Secure-hl_session` = `v1.{sid}.{exp}.{sig}`. `sid` is 32 random
  bytes in base64url. `exp` is Unix seconds (8 h). `sig` is
  HMAC-SHA256(`SESSION_SECRET`, `"v1." + sid + "." + exp`).
- Flags: `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`.
  `__Secure-` rather than `__Host-`, because `__Host-` requires `Path=/`.
- Verification is pure computation: format, version, constant-time signature
  compare, `exp` in the future and no more than 8 h ahead.
- `sid` is the namespace for the session's Blobs keys (ADR 002).
- Logout clears the cookie. There's **no server-side revocation list**.
- The `v1` prefix lets a future format be added side by side.

## Consequences

- A copied cookie stays valid until it expires (at most 8 h), even after
  logout. Mitigations: `HttpOnly` (no script access), `Secure`,
  `SameSite=Strict`, `Path=/api`, a strict CSP with no inline scripts, and the
  short lifetime.
- **Emergency revocation:** rotate `SESSION_SECRET` in the Netlify UI and
  trigger a new deploy (env changes apply only to new deploys). Every session
  becomes invalid. That's a lead task, and it goes in `docs/deploy.md` (Sol).
- Jobs and proposals belong to a session. After a re-login, earlier
  unfinished proposals can't be opened. They expire within 24 h anyway, and
  the agent can regenerate them.
- No Blobs read per request, so auth can't fail because of a storage outage.

## Alternatives considered

| Option | Why not (for now) |
| --- | --- |
| Session records in Blobs, with revocation | One strong read on every request, plus cleanup. Worth adding only if Rook rates the "copied cookie after logout" risk High |
| A revocation list checked only on state-changing endpoints | A reasonable middle ground. Keep it as the first upgrade if needed |
| JWT library | Same idea with more surface (algorithm confusion). A hand-rolled HMAC on four fields is smaller and easier to test |
| Basic auth at the CDN | Netlify's password protection for sites isn't on the Free plan (unverified), and it gives no logout |
