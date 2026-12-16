# Environment variables on the Free plan

Sources:
- https://docs.netlify.com/build/environment-variables/overview/
- https://docs.netlify.com/build/environment-variables/get-started/
(read 2026-12-16)

- Set them in the Netlify UI (Site configuration → Environment variables) or with the CLI (`netlify env:set NAME value`).
- Variables set in `netlify.toml` `[build.environment]` are available to builds **but not to functions at runtime**. Never put secrets in `netlify.toml`, which is committed.
- **Scopes** (builds / functions / runtime only) and secret-value masking are **Pro and above**. On the Free plan (D5) every variable is visible to builds too. So:
  - Build scripts (`scripts/*`, `npm run build`) must never read secret vars.
  - `scan:secrets` fails the build if `sk-ant-`, `github_pat_` or `ghp_` appears in `public/`.
- Read-only variables Netlify provides: `URL` (main site URL), `DEPLOY_URL`, `SITE_NAME`, `SITE_ID`, `CONTEXT`.
- Changing a variable needs a new deploy before functions see it.

Hookline vars (lead sets them): ANTHROPIC_API_KEY, GITHUB_TOKEN, GITHUB_REPO, SESSION_SECRET, CONSOLE_PASSWORD_HASH, DAILY_CLAUDE_CALL_CAP, DATAMUSE_API_KEY (from 2027-02-01).
