# Hookline research docs

Research for **Hookline**, a mobile-friendly, installable music PWA for
songwriters (rhyme finder with a Fit score, syllable counter, offline lyric
notebook). It's built on the free Datamuse API and deployed on Netlify, with
an in-app **Agent Console** where the user can chat with the project's AI
agents and approve agent-proposed code changes.

These files are context for the team of expert agents (in `.claude/agents/`)
that will build the app. Read this index first, then the doc for your area.

| # | Doc | Covers | Primary readers |
| --- | --- | --- | --- |
| 01 | [Use case and scoring](01-use-case-and-scoring.md) | The app concept, verified Datamuse fields, the **Fit score** formula with worked examples, the API-key deadline | Product, Front-end, QA |
| 02 | [PWA installability](02-pwa-installability.md) | Manifest, iPhone vs Android install behaviour, the service-worker caching plan, when Capacitor would be needed | Front-end, Designer, QA |
| 03 | [Architecture](03-architecture.md) | Static site plus Netlify Functions, repo layout, Netlify limits (60 s / 15 min), Blobs, env vars, rate limits | Back-end, DevOps |
| 04 | [Agent Console and security](04-agent-console-and-security.md) | Agent listing, Claude API usage, propose → approve → GitHub commit → redeploy, password gate, fine-grained token, path allow-list, long jobs | Back-end, Security, Front-end |
| — | [API contract](api.md) | Exact contract for every `/api/*` endpoint: method, auth, request/response JSON, errors, rate limits, Blobs keys, limits | Console, Datamuse, QA, Security |
| — | [ADRs](adr/) | Technical decisions that are costly to reverse (001 single commit, 002 Blobs consistency, 003 background jobs, 004 session cookie) | Engineers, Security |
| — | [Decisions log](decisions.md) | The lead's decisions (D1–D7) and what follows from them, including what the Netlify Free plan means | Everyone |
| — | [Expert roster](expert-roster.md) | The 11 roles, their skills and who shares them | orchestrator, meta-agent |
| — | [Backlog](backlog.md) | Release 1 stories with Given/When/Then criteria, owners and the wave plan | Everyone, QA |
| — | [Status](status.md) | In progress, done, blocked and lead-only tasks | Lead, orchestrator |
| — | [Deploy](deploy.md) | Connecting Netlify, env vars on the Free plan, the console password hash, release steps, smoke checks, rollback | Lead, netlify-engineer |
| 05 | [Testing and accessibility](05-testing-and-accessibility.md) | Test pyramid, Playwright + axe, real-device checks, WCAG 2.2 AA requirements, definition of done | QA, Front-end, Designer |

## Key decisions

1. **Use case:** a lyric and rhyme helper. The API directory
   (mcp-api.netlify.app) lists "Rhyme helper for lyrics" as Datamuse's first
   build idea.
2. **The brief's "beach day" score doesn't apply to a word API.** It has been
   replaced with a **Fit score**: how well a candidate word fits a lyric line,
   built from `numSyllables`, the `f:` frequency tag, part-of-speech tags,
   rhyme type and the normalized `score`. See doc 01.
3. **The browser never calls third-party APIs.** Datamuse, Claude and GitHub
   are called only from Netlify Functions, and the CSP enforces
   `connect-src 'self'`.
4. **Plain PWA, no native wrapper,** for the MVP.
5. **Agent changes need human approval.** They're committed as a single
   commit through the GitHub Git Database API. Only allow-listed paths can
   change, and agents can never edit functions, the console, the service
   worker, dependencies or their own definitions.
6. **Long jobs** run as Netlify background functions (≤15 min), with state
   in Netlify Blobs (strong-consistency reads). Chat streams within the 60 s
   limit.
7. **Default model** `claude-opus-5-5` (agent files can choose `sonnet` →
   `claude-sonnet-5-5` or `haiku` → `claude-haiku-5-5`).

## Open items for the user (agents can't do these)

- [ ] **Request a Datamuse API key before February 1, 2027.** After that
      date, every request needs one (100k requests a day per key). Use the
      [feedback form](https://www.onelook.com/?c=about&sel=api#feedback).
- [ ] Create a **Claude API key** and set `ANTHROPIC_API_KEY` in Netlify
      (Site settings → Environment variables; the Free plan has no scopes, see D5).
- [ ] Create a **fine-grained GitHub token**: only `lgriffin08/final-project`,
      Contents read/write, with an expiration. Set it as `GITHUB_TOKEN`.
- [ ] Choose a console password and set `CONSOLE_PASSWORD_HASH` and
      `SESSION_SECRET` (the build team will provide a helper script).
- [ ] Connect this GitHub repo to a Netlify site (continuous deployment from
      `main`).
- [ ] Optional: protect the `main` branch on GitHub (block force-pushes).
      Approve still works, because it fast-forwards `main` and never force-pushes.
- [x] ~~Choose the Netlify plan~~ → **Free** for now (D5). After the first
      deploy, check that the code-based rate limits took effect.
- [x] ~~Commit flow~~ → Approve commits **straight to `main`** (D4).
- [x] ~~GitHub credential type~~ → **fine-grained personal access token** (D6).

## Freshness

All sources were read on **2026-12-16**. The Datamuse rhyme relations
(`rel_rhy`, `rel_nry`) were confirmed with a live request that day. They
work, but they no longer appear in the docs table. Netlify limits change
over time: re-check doc 03's table if a function times out.
