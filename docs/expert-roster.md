# Hookline expert roster

**Decision (from the project lead):** Hookline is a PWA on Netlify: a static
front end, Netlify Functions for the Datamuse, Claude and GitHub calls, and
no other servers. This roster lists the experts (agents) needed to design,
build, test and deploy it, and to run its Agent Console.

## 1. Roles

| # | Agent (`.claude/agents/<id>.md`) | Persona | One-line job description |
| --- | --- | --- | --- |
| 1 | `orchestrator` | Mira | Runs the team: turns the lead's goals into a plan, routes each task to the right expert, enforces the review gates and reports status. |
| 2 | `meta-agent` | Kit | Builds, tests and improves the agents themselves: writes and tunes the agent files, their tool scopes and prompts, and retires or adds roles when the work changes. |
| 3 | `software-architect` | Ada | Owns the system design: the static-plus-Functions architecture, module boundaries, API contracts and decision records (ADRs), and keeps every change inside Netlify's limits. |
| 4 | `datamuse-api-integrator` | Lex | Owns everything Datamuse: the `/api/words` proxy, query design, caching, the Fit-score logic and the February 2027 API-key migration. |
| 5 | `mobile-pwa-engineer` | Jun | Builds the installable mobile front end: manifest, service worker, offline notebook, the iOS and Android install flows, and the app screens in plain HTML, CSS and JS. |
| 6 | `security-engineer` | Rook | Reviews and threat-models the whole app, especially the Agent Console: auth, secrets, token scope, path allow-list, CSP, rate limits and prompt injection. Can block a release. |
| 7 | `agent-console-engineer` | Ivy | Builds the Agent Console end to end: agent listing, streaming chat with the Claude API, background proposal jobs, and Approve → GitHub commit, all from Netlify Functions. |
| 8 | `ui-designer-apple-liquid-glass` | **Sable** | Designs Hookline's visual layer in an Apple Liquid Glass style: translucent materials, depth, colour, type, iconography, motion and the design tokens. |
| 9 | `ux-designer-apple-hig` | **Wren** | Designs flows, navigation, states and copy following Apple's Human Interface Guidelines, so Hookline feels native on iPhone and still works on Android. |
| 10 | `qa-engineer` | Pia | Proves it works: unit, function and end-to-end tests, mobile emulation, accessibility scans, real-device checklists and acceptance checks against each story. |
| 11 | `netlify-engineer` | Sol | Owns the platform: `netlify.toml`, builds, environment variables, Functions and Blobs configuration, rate limiting, deploys, rollbacks and post-deploy smoke checks. |

### Added roles: none

All the required roles together cover the work this app needs:

- **Product scope and backlog** belong to the orchestrator, with the lead
  making the final calls.
- **Accessibility** is shared by Wren, Sable and QA.
- **Copywriting** belongs to Wren.
- **Documentation** is everyone's job, with the orchestrator as owner.

A separate product manager, data engineer, back-end generalist or DevOps
role would only duplicate these owners. If Hookline later adds accounts,
payments or an App Store build (for example with Capacitor), add a
**native/mobile-release engineer** and revisit the security role.

## 2. Skills, and which agents share them

**Owner** is accountable for the skill. **Also** means the agent uses it
regularly and must be competent in it.

| # | Skill | What it covers | Owner | Also |
| --- | --- | --- | --- | --- |
| S1 | Team orchestration | Planning, task routing, dependency ordering, review gates, status reports | orchestrator | meta-agent |
| S2 | Agent design and prompt engineering | Claude Code subagent files (frontmatter: `name`, `description`, `tools`, `model`), personas, least-privilege tool scopes, evaluating and iterating agent prompts | meta-agent | orchestrator, agent-console-engineer |
| S3 | Software architecture | System design, API contracts, ADRs, trade-off analysis, keeping within platform limits | software-architect | orchestrator, netlify-engineer, security-engineer |
| S4 | Netlify Functions (TypeScript) | Modern `(Request, Context) → Response` functions, `config.path`, the 60 s sync and streaming limits, 15 min background functions, payload limits | netlify-engineer | agent-console-engineer, datamuse-api-integrator, software-architect |
| S5 | Netlify platform operations | `netlify.toml`, build pipeline, environment variables with the Functions scope, continuous deploy from `main`, Deploy Previews, rollbacks, code-based rate limiting | netlify-engineer | software-architect, security-engineer |
| S6 | Netlify Blobs and async jobs | Stores, strong vs eventual consistency, job state, idempotent retries, polling | agent-console-engineer | netlify-engineer, software-architect |
| S7 | Datamuse API | `/words` and `/sug` parameters, `md` metadata flags, `rel_rhy`/`rel_nry`, rate limits, attribution, the 2027 key requirement | datamuse-api-integrator | software-architect, qa-engineer |
| S8 | Caching strategy | CDN cache headers on functions, service-worker runtime caches, client LRU | datamuse-api-integrator | mobile-pwa-engineer, netlify-engineer |
| S9 | Scoring and domain logic | The Fit-score formula, weights and fixtures (doc 01), syllable counting | datamuse-api-integrator | qa-engineer, orchestrator |
| S10 | Claude API | Messages API, streaming, tool use with a manual loop, model IDs and aliases, adaptive thinking and `effort`, `stop_reason` handling including refusals, error types | agent-console-engineer | meta-agent, security-engineer |
| S11 | GitHub REST API | Fine-grained PATs, the contents API, the Git Database API (blobs, trees, commits, refs) for single-commit changes, 409 handling, branch protection | agent-console-engineer | security-engineer, netlify-engineer |
| S12 | Application security | Password hashing (scrypt), signed session cookies, CSRF and Origin checks, CSP, secret handling, path allow-lists, rate limits, prompt-injection defence, threat modelling | security-engineer | agent-console-engineer, netlify-engineer, software-architect |
| S13 | PWA engineering | Manifest, service-worker lifecycle and update flow, offline storage (IndexedDB), install behaviour on iOS 26 and Android WebAPK, when Capacitor is needed | mobile-pwa-engineer | qa-engineer, netlify-engineer, ux-designer-apple-hig |
| S14 | Front-end engineering | Semantic HTML, modern CSS, ES modules with no framework, performance budgets | mobile-pwa-engineer | agent-console-engineer, ui-designer-apple-liquid-glass |
| S15 | Apple HIG interaction design | Tab bars, navigation, sheets, gestures, safe areas, Dynamic Type, empty, loading and error states, UX writing | ux-designer-apple-hig | ui-designer-apple-liquid-glass, mobile-pwa-engineer |
| S16 | Liquid Glass visual design | Translucent materials with `backdrop-filter`, layering and depth, colour, typography with the system font stack, motion, design tokens | ui-designer-apple-liquid-glass | ux-designer-apple-hig, mobile-pwa-engineer |
| S17 | Accessibility (WCAG 2.2 AA) | Contrast over translucent surfaces, `prefers-reduced-transparency` and `prefers-reduced-motion`, focus, target size, screen readers (VoiceOver, TalkBack), live regions | ux-designer-apple-hig | ui-designer-apple-liquid-glass, qa-engineer, mobile-pwa-engineer |
| S18 | Test automation | Vitest unit and function tests with mocked `fetch`, Playwright on WebKit and Chromium device profiles, axe scans, never hitting real APIs in CI | qa-engineer | mobile-pwa-engineer, agent-console-engineer, datamuse-api-integrator, netlify-engineer |
| S19 | Release verification | Real-device install and offline checks, smoke tests on the live URL, acceptance sign-off | qa-engineer | netlify-engineer, orchestrator |
| S20 | Technical writing | Clear docs in `docs/`, ADRs, runbooks, the lead's to-do lists | orchestrator | every agent |

### The same skills as a matrix

Owner = ●, also uses = ○.

| Skill | orch | meta | arch | datamuse | pwa | sec | console | Sable | Wren | qa | netlify |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| S1 Orchestration | ● | ○ | | | | | | | | | |
| S2 Agent design | ○ | ● | | | | | ○ | | | | |
| S3 Architecture | ○ | | ● | | | ○ | | | | | ○ |
| S4 Netlify Functions | | | ○ | ○ | | | ○ | | | | ● |
| S5 Netlify ops | | | ○ | | | ○ | | | | | ● |
| S6 Blobs and jobs | | | ○ | | | | ● | | | | ○ |
| S7 Datamuse | | | ○ | ● | | | | | | ○ | |
| S8 Caching | | | | ● | ○ | | | | | | ○ |
| S9 Scoring | ○ | | | ● | | | | | | ○ | |
| S10 Claude API | | ○ | | | | ○ | ● | | | | |
| S11 GitHub API | | | | | | ○ | ● | | | | ○ |
| S12 Security | | | ○ | | | ● | ○ | | | | ○ |
| S13 PWA | | | | | ● | | | | ○ | ○ | ○ |
| S14 Front end | | | | | ● | | ○ | ○ | | | |
| S15 Apple HIG UX | | | | | ○ | | | ○ | ● | | |
| S16 Liquid Glass UI | | | | | ○ | | | ● | ○ | | |
| S17 Accessibility | | | | | ○ | | | ○ | ● | ○ | |
| S18 Test automation | | | | ○ | ○ | | ○ | | | ● | ○ |
| S19 Release verification | ○ | | | | | | | | | ● | ○ |
| S20 Writing | ● | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ |

## 3. Notes for the meta-agent when writing these agent files

- **Least privilege.** The security engineer is read-only (Read, Grep, Glob,
  Bash for tests). Designers write only to `docs/design/**` and
  `public/styles/**`. Only the agent-console engineer and netlify-engineer
  touch `netlify/**`.
- **The Apple style is inspiration, not copying.** Sable and Wren follow the
  *principles* of Liquid Glass and the HIG. They use the system font stack
  (`-apple-system, system-ui, …`) rather than bundling Apple fonts, and
  draw original icons rather than reusing Apple's symbols or trademarks.
  Every translucent surface needs a solid fallback, both when
  `prefers-reduced-transparency` is set and when its contrast fails.
- **Console-visible personas.** Each agent file has a `## Personality`
  paragraph in its body, so the Agent Console can list it (doc 04 §1).
- **Mapping from the first team.** The seven agents already in
  `.claude/agents/` map onto this roster:
  - `product-manager` folds into `orchestrator`.
  - `ux-designer` splits into Sable (visual) and Wren (UX).
  - `frontend-engineer` becomes `mobile-pwa-engineer`.
  - `backend-engineer` splits into `agent-console-engineer`,
    `datamuse-api-integrator` and `software-architect`.
  - `devops-engineer` becomes `netlify-engineer`.
  - `security-engineer` and `qa-engineer` keep their roles.
  - New: `meta-agent`.

  The meta-agent should migrate them rather than keep both sets.
