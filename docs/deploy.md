# Deploying Hookline to Netlify

Owner: netlify-engineer (Sol). Plan: Netlify **Free** (D5). Deploys: every
push to `main` (D4), including console Approve commits.

**Short version:** connect the repo, set the env vars below in the Netlify
UI, deploy, run the smoke checks. If a deploy is bad, publish the previous
deploy, then revert the commit.

## 1. What the build does

`netlify.toml` runs `npm run build`, which is:

```
npm run build:agents   # .claude/agents/*.md -> public/agents.json
npm test               # Vitest: unit + function tests
npm run scan:secrets   # fails on sk-ant-, github_pat_, ghp_ in public/
```

Any step failing stops the deploy, so the live site stays on the last good
version. Publish directory: `public/`. Functions: `netlify/functions/`.
Node 22. Playwright e2e tests do not run on Netlify; run them locally with
`npm run test:e2e`.

## 2. Connect the repo (lead, once)

1. Netlify dashboard → **Add new site → Import an existing project → GitHub**.
2. Pick `lgriffin08/final-project`. Allow Netlify's GitHub app access to that
   repo only.
3. Branch to deploy: `main`. Leave build command and publish directory empty
   (they come from `netlify.toml`).
4. Site configuration → Build & deploy → Continuous deployment: confirm
   **Builds: active** and production branch `main`.
5. Optional: rename the site (Site configuration → Site details) so the URL
   is `https://<name>.netlify.app`.

## 3. Environment variables (lead, once)

Set them in **Site configuration → Environment variables → Add a variable**.
Never put them in `netlify.toml` (Functions can't see those anyway), in the
repo or in chat.

> **Free plan:** there are no scopes. Every variable, secrets included, is
> also visible to the build. That's why build scripts never read them and
> `scan:secrets` checks `public/`. Never add `env` or `printenv` to a build
> command.

| Name | Secret? | Value | How to get it |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes | Claude API key | Anthropic Console → API keys. Set a spend limit there too. |
| `GITHUB_TOKEN` | yes | Fine-grained PAT (D6) | GitHub → Settings → Developer settings → Fine-grained tokens. Repository access: only `lgriffin08/final-project`. Permissions: **Contents: Read and write**, nothing else. Set an expiration date. |
| `GITHUB_REPO` | no | `lgriffin08/final-project` | |
| `CONSOLE_PASSWORD_HASH` | yes | `scrypt$<saltHex>$<hashHex>` | See section 4. Never store the password itself. |
| `SESSION_SECRET` | yes | ≥ 32 random bytes, hex | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` on your own machine |
| `DATAMUSE_API_KEY` | yes | Datamuse key | Optional until 2027-02-01 (doc 01) |
| `DAILY_CLAUDE_CALL_CAP` | no | e.g. `200` | Your daily ceiling on Claude calls |

Netlify injects `URL`, `SITE_NAME` and `SITE_ID` itself. Don't set them.

**Env var changes apply only to new deploys.** After adding or changing a
variable: Deploys → **Trigger deploy → Deploy site**.

## 4. Console password hash

Run this on your own computer, in the repo, after `npm install`:

```
npm run hash-password
```

It asks for the password twice (hidden, at least 12 characters) and prints
one line like `scrypt$9f…$a3…`. Paste that whole line as the value of
`CONSOLE_PASSWORD_HASH`. The script reads the password only from the
keyboard or stdin, never from arguments or env vars, and prints only the
hash. Format: 16-byte random salt, 64-byte key, `crypto.scrypt` with the
OWASP minimum cost N=2^17, r=8, p=1 (needs `maxmem` of 256 MiB; it takes
about a second). The password is normalized with Unicode NFKC first, and
the console's verifier does the same, so use the same parameters on both
sides.

To change the password: run it again, replace the variable, trigger a
deploy.

## 5. Shipping a release

Gates (CLAUDE.md): design specs → `npm test` green → Rook has no open
Critical/High → Pia signs off → Sol ships.

```
npm ci
npm run build          # must be green
npm run test:e2e       # must be green
git push origin main   # Netlify builds and publishes
```

Watch Deploys in the dashboard until the deploy is **Published**.

## 6. Smoke checks after each deploy

Replace `$SITE` with the live URL.

```
curl -sI $SITE/manifest.webmanifest | grep -i -E '^(HTTP|content-type)'
#   200, application/manifest+json
curl -sI $SITE/ | grep -i content-security-policy
#   contains connect-src 'self'
curl -sI $SITE/sw.js | grep -i cache-control
#   no-cache
curl -s -D - "$SITE/api/words?rel_rhy=heart&md=fsp" -o /dev/null | grep -i -E '^(HTTP|content-type|cache-control)'
#   200, application/json, public, max-age=86400
curl -s -o /dev/null -w '%{http_code}\n' $SITE/api/agents
#   401
for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w '%{http_code} ' -X POST \
  -H 'Content-Type: application/json' -H "Origin: $SITE" \
  -d '{"password":"wrong-password-smoke"}' $SITE/api/auth/login; done; echo
#   401 401 401 401 401 429  (rate limit active)
curl -s $SITE/ $SITE/src/app.js | grep -c -E 'sk-ant-|github_pat_|ghp_'
#   0
```

In a browser: the service worker activates (DevTools → Application), and a
second load works offline. First deploy only: in the dashboard, confirm the
code-based rate-limit rules are listed as applied (D5).

Note: the login smoke test counts toward the lockout (10 failures → 15 min).
Run it once per deploy, not repeatedly.

## 7. Rollback

1. **Stop the bleeding (1 minute):** Deploys → pick the last good deploy →
   **Publish deploy**. The site switches instantly. Netlify keeps
   auto-publishing off until you choose "Start auto publishing" again (or
   until the next manual publish), so new `main` pushes build but don't go
   live.
2. **Fix `main`:** `git revert <bad-sha>` and push (never force-push). For a
   bad console Approve commit, revert that one commit.
3. When the revert deploy builds green, re-enable auto publishing
   (Deploys → **Start auto publishing**) and run the smoke checks.
4. If a secret leaked: rotate it first (Anthropic key, GitHub token,
   `SESSION_SECRET`, password hash), update the env var, trigger a deploy.
   Reverting the commit doesn't remove it from git history.

## 8. Local development

```
npm install            # never run `playwright install`; browsers are preinstalled
npm test               # unit + function tests
npm run serve          # static preview on http://127.0.0.1:4173 (no Functions, /api -> 501)
npm run test:e2e       # Playwright: Pixel 7 (Chromium); iPhone 15 when WebKit is installed
npx netlify dev        # full local stack with Functions and sandboxed Blobs (needs netlify-cli)
```
