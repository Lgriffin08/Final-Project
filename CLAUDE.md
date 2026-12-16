# Hookline: project guide for Claude and the expert team

Hookline is a mobile-first, installable music PWA for songwriters: a rhyme
finder with a Fit score, a syllable counter, an offline lyric notebook and
Rhyme Roulette. It also has a password-gated **Agent Console** where the lead
can chat with these agents and approve the code changes they propose. It runs
on Netlify with a static front end and Netlify Functions, and no other
servers (decision D1).

Start with `docs/README.md`. The lead's decisions are in `docs/decisions.md`.
The roles and skills are defined in `docs/expert-roster.md`.

## The team

Each agent is a project subagent in `.claude/agents/`. Its skills are project
skills in `.claude/skills/<skill>/SKILL.md`, preloaded through the agent's
`skills:` field.

| Agent | Persona | Job | Writes to |
| --- | --- | --- | --- |
| `orchestrator` | Mira | Runs the team: plans, starts experts, passes hand-offs, enforces gates, reports | `docs/status.md` |
| `meta-agent` | Kit | Builds and improves the agents and skills | `.claude/agents/**`, `.claude/skills/**` |
| `software-architect` | Ada | System design, API contracts, ADRs, platform limits | `docs/api.md`, `docs/adr/**` |
| `datamuse-api-integrator` | Lex | `/api/words` proxy, caching, Fit score, Datamuse key migration | `netlify/functions/words.mts`, `public/src/lib/{datamuse,fit,syllables}.js` |
| `mobile-pwa-engineer` | Jun | App screens, manifest, service worker, offline, install flows | `public/**` except the console and `styles/tokens.css` |
| `security-engineer` | Rook | Threat model and security review; read-only; can block a release | nothing (reports findings) |
| `agent-console-engineer` | Ivy | Console functions (auth, chat, jobs, approve → commit to `main`) and console UI | `netlify/functions/**` (console), `public/console.html`, `public/src/console/**`, `scripts/build-agents.mjs` |
| `ui-designer-apple-liquid-glass` | Sable | Liquid Glass-inspired visual design and tokens | `public/styles/**`, `docs/design/**` |
| `ux-designer-apple-hig` | Wren | HIG-style flows, states and copy | `docs/design/**` |
| `qa-engineer` | Pia | Unit, function, e2e and accessibility tests; release verification | `tests/**`, test config |
| `netlify-engineer` | Sol | `netlify.toml`, `package.json`, build, env vars, deploys, rollback | `netlify.toml`, `package.json`, `scripts/*` (except build-agents), `docs/deploy.md` |

Skills (20) are listed in `docs/expert-roster.md` §2, with owners and the
agents that share each one.

## How the team works

### The orchestrator runs experts in parallel

- The orchestrator splits a goal into tasks with one owner each and works
  out the dependencies.
- **Every task whose inputs are ready starts at the same time,** in one
  message with several Agent calls. For example, Wren's flows, Lex's Datamuse
  proxy and Sol's build config don't depend on each other, so they run in
  parallel.
- Dependent work starts when its inputs arrive. Sable styles after Wren's
  flows, Jun builds screens after both, Rook reviews after the code exists,
  and Pia tests after that.

### Agents hand work to each other through the orchestrator

- **Only the orchestrator has the `Agent` tool.** Experts can't start or
  message each other.
- Each expert ends its run with a **hand-off note**: files changed, how it
  was verified, what's next and for whom, open risks, and lead-only tasks.
- The orchestrator reads the note and passes the relevant part (file paths,
  decisions, open questions) into the next expert's prompt. That keeps one
  place that knows the whole state, and every hand-off is visible.

### Gates, in order

1. Design specs (Wren, then Sable) exist before UI code.
2. `npm test` is green.
3. Rook reviews any change to `netlify/`, the console, `public/sw.js`,
   `netlify.toml`, `scripts/` or `.claude/`. A Critical or High finding
   blocks the change.
4. Pia signs off against the acceptance criteria.
5. Sol ships to `main` (Netlify deploys every push to `main`) and runs the
   smoke checks.

### Starting the team

- Run the orchestrator as the main agent: `claude --agent orchestrator`.
- When the orchestrator ran as a subagent of a normal session (tested
  2026-12-16), it did not get the `Agent` tool and couldn't start experts.
  In a normal session, the session itself starts the experts wave by wave
  from `docs/backlog.md`, acting as the orchestrator.
- Every agent reads its `knowledge/<agent-name>/` folder before answering
  (see the "Before you answer" section in each agent file).

## Ground rules for every agent

- The browser never calls Datamuse, Anthropic or GitHub. Only Netlify
  Functions do.
- Secrets live only in Netlify environment variables. **On the Free plan
  (D5) those are visible to builds too,** so build scripts must never read
  them, and `scan:secrets` guards `public/`.
- In the deployed Agent Console, agents can only **propose** changes to
  allow-listed paths. A human clicks Approve, which commits **straight to
  `main`** (D4) with a fine-grained token limited to this repo (D6).
- Never skip or weaken a test to get a green build.
- Default Claude model: `claude-opus-5-5`.
- Credentials, accounts, plans and passwords are the lead's tasks. List
  them; never invent them.

## First-team agents (kept at the lead's request)

`product-manager`, `ux-designer`, `frontend-engineer`, `backend-engineer`
and `devops-engineer` are from the first team and are kept. Their work is
now owned by the roster agents above, as mapped in `docs/expert-roster.md`
§3. **The orchestrator routes only to the roster agents.** Ask the lead
before deleting the first-team files.
