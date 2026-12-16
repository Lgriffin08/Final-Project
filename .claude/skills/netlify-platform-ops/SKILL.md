---
name: netlify-platform-ops
description: "Operating Hookline on Netlify: netlify.toml, build pipeline, environment variables on the Free plan, continuous deploy from main, rollbacks, rate limiting. Use for build, config or deploy work."
user-invocable: false
---
# Netlify platform operations

## Config (`netlify.toml`)
Build command `npm run build` (generates agent metadata, runs tests and the secret scan). Publish `public`. Functions in `netlify/functions`. Security headers and the CSP from doc 03. Set `Cache-Control: no-cache` on `/sw.js`.

## Free plan (D5)
- **No env-var scopes:** every variable is visible to builds too. Build scripts must never read or print `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `SESSION_SECRET` or `CONSOLE_PASSWORD_HASH`.
- Background functions and Blobs are available. Watch the monthly usage allowance in the dashboard.
- Rate limiting: use code-based `config.rateLimit`. After the first deploy, confirm the rules are active.

## Deploys
- Continuous deploy from `main`. Every push to `main`, including console Approve commits (D4), builds and publishes.
- A failing test or secret-scan hit must fail the build, so a bad deploy never publishes.
- Env var changes only apply after a new deploy. Trigger one after changing them.
- **Rollback:** Deploys → pick the last good deploy → "Publish deploy". Then revert the bad commit on `main`.

## After each deploy, smoke-check
The manifest loads, the service worker registers, `/api/words?rel_rhy=heart` returns JSON, and `/api/agents` returns 401 without a session.
