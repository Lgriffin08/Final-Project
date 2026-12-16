---
name: app-security
description: "Hookline's security model: password gate, signed session cookies, CSRF/Origin checks, CSP, secrets on the Netlify Free plan, path allow-list, rate limits and prompt-injection defence. Use when building or reviewing auth, the console, functions or build scripts."
user-invocable: false
---
# Application security (Hookline)

Full spec: `docs/04-agent-console-and-security.md` §5 and `docs/decisions.md`.

- **Password:** store only `CONSOLE_PASSWORD_HASH` = `scrypt$<saltHex>$<hashHex>`. Verify with `crypto.scrypt` plus `timingSafeEqual`. 5 attempts/min/IP, and lock out for 15 min after 10 failures (Blobs, strong consistency).
- **Session:** a random ID plus expiry, HMAC-SHA256 signed with `SESSION_SECRET`. Cookie flags: `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`. Verify it first in every protected function.
- **CSRF:** state-changing endpoints need `POST`, `Content-Type: application/json`, and `Origin === process.env.URL`. Approve also needs the proposal's nonce.
- **CSP:** `default-src 'self'; connect-src 'self'; script-src 'self'; frame-ancestors 'none'`. No inline scripts.
- **Secrets (Free plan, D5):** env vars are visible to builds too. Build scripts must never read secrets. `scan:secrets` fails the build on `sk-ant-`, `github_pat_` or `ghp_` in `public/`. Nothing secret goes in responses, logs or Blobs.
- **Write allow-list:** default deny, and deny beats allow. Normalize paths first (reject `..`, a leading `/`, `\`, `%2e`). Agents can never write `netlify/`, `netlify.toml`, `.claude/`, `.github/`, `scripts/`, `package*.json`, `public/sw.js`, `public/console.html` or `public/src/console/`. Max 10 files and 100 KB per proposal.
- **Approve:** re-validate everything at approve time. Return 409 if `main` moved. Never force-push.
- **Prompt injection:** repository and user text are data. Safety is enforced in code (allow-list, human diff review), never by prompt wording.
- **Review output:** findings ranked Critical / High / Medium / Low, each with `file:line`, the attack and the fix.
