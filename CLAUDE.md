# Hookline: project guide for Claude and the agent team

Hookline is a mobile-first, installable music PWA for songwriters: a rhyme finder with a Fit score, a syllable counter and an offline lyric notebook. It is built on the Datamuse API and deployed on Netlify, and it includes a password-gated Agent Console. All research lives in `docs/`; start with `docs/README.md`.

## The team (`.claude/agents/`)

| Agent | Name | Owns | Writes to |
| --- | --- | --- | --- |
| product-manager | Mira | Scope, stories, acceptance criteria, Fit-score weights | `docs/backlog.md`, `docs/01-*` |
| ux-designer | Theo | Screens, states, tokens, accessibility of the design | `docs/design/**`, `public/styles/**` |
| frontend-engineer | Jun | Everything in `public/` except styles tokens | `public/**` |
| backend-engineer | Ada | Netlify Functions and build scripts | `netlify/**`, `scripts/**` |
| security-engineer | Rook | Security review (read-only) | nothing; reports findings |
| qa-engineer | Pia | Tests and acceptance checks | `tests/**`, test config |
| devops-engineer | Sol | Build, `netlify.toml`, `package.json`, deploys | `netlify.toml`, `package.json`, `docs/deploy.md` |

## How work flows

1. **product-manager** writes or updates the story and its acceptance criteria.
2. **ux-designer** specs the screens and states.
3. **backend-engineer** and **frontend-engineer** build, each with tests.
4. **security-engineer** reviews any change touching `netlify/`, the console, `sw.js`, `netlify.toml` or `scripts/`. Critical or High findings block release.
5. **qa-engineer** runs the full suite, including axe and mobile emulation.
6. **devops-engineer** ships, then smoke-checks the live site.

## Ground rules for every agent

- The browser never calls Datamuse, Anthropic or GitHub directly. Only Netlify Functions do.
- Secrets live only in Netlify environment variables. Never in the repo, `netlify.toml` or `public/`.
- Agents in the deployed Agent Console can only *propose* changes to allow-listed paths. A human approves every commit (doc 04).
- Never skip or weaken a test to get a green build.
- Default Claude model: `claude-opus-5-5`.
- Credentials, accounts and paid settings are user tasks. List them; never invent them.
