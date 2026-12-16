# Decisions log

Decisions made by the project lead. Each one records what was decided, what
it changes and which docs follow from it. Newest last.

| ID | Date | Decision | Consequences |
| --- | --- | --- | --- |
| D1 | 2026-12-16 | **Hookline is a PWA on Netlify:** a static front end, Netlify Functions for the Datamuse, Claude and GitHub calls, and no other servers. | Architecture in [03](03-architecture.md). No databases or VMs. State lives in Netlify Blobs. |
| D2 | 2026-12-16 | **The app is named Hookline.** | All docs and agents use "Hookline". |
| D3 | 2026-12-16 | **No rip-current proxy.** | Nothing to build. Hookline has no beach or rip-current feature, so no such data source or proxy is planned. The only proxy is `/api/words` for Datamuse, which stays because it carries the 2027 API key ([01](01-use-case-and-scoring.md)). |
| D4 | 2026-12-16 | **Approve commits straight to `main`.** | No agent branch and no PR step. Approve makes one commit on `main` through the GitHub Git Database API, and Netlify's continuous deploy publishes it ([04](04-agent-console-and-security.md) §4). Safety comes from the path allow-list, the full diff review, the approve-time re-check and the 409 when `main` has moved. Rollback is a Netlify "publish previous deploy" or a revert commit. |
| D5 | 2026-12-16 | **Stay on the Netlify Free plan for now.** | See "What the Free plan means" below. |
| D6 | 2026-12-16 | **Use a fine-grained personal access token** for GitHub. | Only `lgriffin08/final-project`, Contents read and write, nothing else, with an expiration date. Stored only in the `GITHUB_TOKEN` env var ([04](04-agent-console-and-security.md) §5.2). |
| D7 | 2026-12-16 | **Build the full expert roster** from [expert-roster.md](expert-roster.md) as project subagents, with project skills wired to them through the `skills:` field. | `.claude/agents/` and `.claude/skills/`. `CLAUDE.md` explains the team. |

## What the Free plan means (D5)

Checked against Netlify docs on 2026-12-16:

- **Background functions are available on Free.** The docs list them on
  "Credit-based plans, including Free, Personal, and Pro". The 15-minute
  proposal jobs work as designed.
- **Netlify Blobs and Functions** work on Free, within the plan's monthly
  usage allowance. Watch usage in the Netlify dashboard. The daily Claude
  call cap (`DAILY_CLAUDE_CALL_CAP`) also keeps Claude costs bounded,
  separately from Netlify.
- **Rate limiting:** the docs say rate limiting applies to all plans, with
  full functionality on Enterprise. Code-based rules (`config.rateLimit` in
  a function) are what Hookline uses. After the first deploy, confirm the
  rules took effect with the docs' "Verify that code-based rules are
  applied" step. The Blobs-based fallback limiter in doc 03 stays as a
  backstop either way.
- **No environment-variable scopes.** Netlify allows scoping variables
  (Builds / Functions / …) only on Pro and above. On Free, **every
  variable, secrets included, is visible to the build as well as to
  Functions.** Mitigations:
  1. Build scripts (`scripts/*.mjs`) must never read or print secret
     variables. The netlify-engineer and security-engineer review every
     build-script change.
  2. The build ends with `scan:secrets`, which fails the deploy if a token
     pattern shows up in `public/`.
  3. Never echo `env` in build logs.
- **Deploy Previews** still work, but under D4 Approve doesn't use them.
