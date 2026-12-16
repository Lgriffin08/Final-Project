# ADR 005: Supabase Auth user accounts replace the shared console password

- Status: proposed (accepted when the lead records D8, D9 and D11 in [decisions.md](../decisions.md))
- Date: 2026-12-16
- Deciders: software-architect (Ada), following the lead's request for Supabase Auth. Rook reviews the trade-offs below.
- Supersedes: [ADR 004 stateless HMAC session cookie](004-stateless-hmac-session-cookie.md)
- Related: [ADR 006 token verification and role check](006-token-verification-and-role-check.md), [ADR 007 browser to Supabase, CSP and vendored supabase-js](007-browser-to-supabase-csp-and-vendored-supabase-js.md), [ADR 002 Blobs keys](002-blobs-strong-consistency-and-key-scoping.md)
- Contract: [api.md §2.7, §4](../api.md#27-bearer-token-and-role)

Decision IDs used below are the ones proposed in the shared brief. The orchestrator confirms them when it updates `decisions.md`:
D8 = Supabase Auth replaces the console password; D9 = amends D1 (Supabase is a hosted service we don't run); D10 = open, does `/api/words` need a token; D11 = the browser talks to Supabase Auth directly.

## Context

The console currently has one shared password. Its hash is in
`CONSOLE_PASSWORD_HASH`, and a stateless HMAC cookie signed with
`SESSION_SECRET` keeps the lead logged in (ADR 004). The lead now wants:

- real user accounts: email and password (sign up, log in, log out, forgot
  password) and Continue with Google;
- a `profiles` table with a `role` column, default `user`;
- only `super_admin` can open the Agents page, chat with agents or Approve;
- every Netlify Function checks the Supabase access token **and** the role on
  every request;
- only the Supabase project URL and publishable key, never the secret key.

Running our own account system (password storage, email confirmation, reset
emails, OAuth with Google) inside Netlify Functions and Blobs would be a lot
of security-critical code. Supabase Auth provides all of it as a hosted
service. D1 said "no other servers". Supabase is a hosted Auth and Postgres
service that we don't run, so it needs D9 to amend D1.

## Decision

1. **Supabase Auth is the only way to log in.** The shared password and the
   HMAC session cookie are retired when the app is built:
   - env vars `CONSOLE_PASSWORD_HASH` and `SESSION_SECRET` (delete them from
     Netlify after the new auth ships; lead task);
   - endpoints `POST /api/auth/login`, `POST /api/auth/logout`,
     `GET /api/auth/session`;
   - `scripts/hash-password.mjs`, the `auth-lockout` Blobs store and the
     `_shared/auth.ts` session helpers.
2. **The browser signs in with Supabase directly** (D11), using a vendored,
   pinned `supabase-js` with `flowType: 'pkce'` (ADR 007). Google uses a
   full-page redirect, not a popup. Sign-up, log-in, log-out and the reset
   email all go from the browser to `https://<ref>.supabase.co/auth/v1/...`.
   No Netlify Function handles a password.
3. **Hookline's API uses bearer tokens, not cookies.** Every protected call to
   `/api/*` sends `Authorization: Bearer <access_token>`, taken from the
   current `supabase-js` session. Functions verify the token and read the role
   on every request (ADR 006).
4. **New endpoint `GET /api/me`** returns `{ id, email, role }` for any signed-in
   user. The UI uses it to decide whether to show the Agents page. The UI
   decision is cosmetic. The functions enforce the role.
5. **Roles live in `public.profiles`**, one row per `auth.users` row:
   - `id uuid primary key references auth.users on delete cascade`
   - `role text not null default 'user' check (role in ('user','super_admin'))`
   - RLS on, with one `select` policy `(select auth.uid()) = id`; no insert,
     update or delete policies; `revoke insert, update, delete on public.profiles from anon, authenticated`.
   - Rows are created by a `security definer` trigger on `auth.users` with
     `set search_path = ''` and schema-qualified names.
   - Owner of the SQL: supabase-auth-engineer, in `supabase/**`.
6. **`super_admin` is granted only by the lead, by hand,** with one SQL `update`
   in the Supabase SQL editor. No Hookline code path can change a role. The
   server holds no key that could.
7. **Per-session state becomes per-user state.** Blobs keys and per-session
   limits move from the cookie `sid` to the verified user ID (ADR 002, updated).
8. **The agent list moves behind `/api/agents`.** `public/agents.json` is
   retired, because a static file is readable by anyone and the agent list is
   now a super_admin feature.

## Consequences

- **Fewer secrets on our side.** The functions need only `SUPABASE_URL` and
  `SUPABASE_PUBLISHABLE_KEY`, and both are public by design. Two secrets go
  away. No Supabase secret key or `service_role` key is ever set anywhere
  (ADR 006).
- **A second vendor and a new trust boundary.** If Supabase Auth is down,
  nobody can log in and protected functions answer `503 auth_unavailable`.
  The public app (rhyme finder, notebook, offline use) doesn't depend on
  Supabase unless D10 decides otherwise.
- **Tokens live in `localStorage`** (the supabase-js browser default), not in
  an `HttpOnly` cookie. An XSS bug could read the access and refresh tokens.
  That makes the strict CSP (`script-src 'self'`, no inline scripts, vendored
  library) load-bearing. See ADR 007. In exchange, there's no ambient
  credential, so classic CSRF no longer applies. The `Origin` and
  `Content-Type` checks and the Approve nonce stay as defence in depth.
- **Log-out doesn't revoke an access token that was already issued.** It stays
  valid until `exp` (the project's JWT expiry, 1 h by default per the
  Supabase docs; unverified for this project). Role changes and deleted users
  take effect on the very next request anyway, because every request re-reads
  `profiles` (ADR 006).
- **Anyone can create a `user` account.** That's harmless, because a `user`
  can call only `/api/me` (and `/api/words`, which is public). Sign-up abuse
  is Supabase's to rate-limit. Whether to disable public sign-ups or require
  email confirmation is a lead setting in the Supabase dashboard.
- **Re-login no longer orphans jobs and proposals.** They are keyed by user ID,
  not by a random session ID.
- **Free-plan rule (D5) still holds.** Build scripts read no env vars. The URL
  and publishable key reach the browser through a committed
  `public/src/auth/config.js` (ADR 007).
- **Lead tasks:** create the Supabase project; enable asymmetric JWT signing
  keys; set up the Google OAuth client and enable the Google provider; set the
  Site URL and the redirect allow-list; run the migration; grant your own
  `super_admin`; add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to Netlify;
  remove `CONSOLE_PASSWORD_HASH` and `SESSION_SECRET` after cut-over.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Keep the shared password (ADR 004) | Doesn't meet the request: no accounts, no roles, no Google |
| Build accounts ourselves in Functions + Blobs | Password storage, email flows and OAuth are a lot of security-critical code, and Blobs has no transactions for unique emails |
| Netlify Identity | Not what the lead asked for. Its status and Free-plan availability are unverified |
| Supabase session in an `HttpOnly` cookie set by a Function (SSR-style, `@supabase/ssr`) | Needs a function in the login path, cookie plumbing and CSRF tokens again. More moving parts for one admin. Revisit if Rook rates token theft through XSS High |
| Role in the JWT via a custom access token hook | Rejected in ADR 006: up to one token lifetime stale, and the lead wants the role checked on every request |
| Role in `user_metadata` | The user can edit it. Never use it for authorization |
| Role in `app_metadata` | Writing it needs the secret key, which we don't use |
