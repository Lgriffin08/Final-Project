---
name: team-orchestration
description: "Plans Hookline work, routes tasks to the right expert agent, runs independent experts in parallel and enforces review gates. Use when coordinating more than one agent or turning a goal into a plan."
user-invocable: false
---
# Team orchestration (Hookline)

## Plan
1. Restate the goal and its acceptance criteria (from `docs/backlog.md` if one exists).
2. Split it into tasks with one owner each. Use the routing table in `CLAUDE.md`.
3. Mark the dependencies. Anything without a dependency runs **in parallel**: start those experts in one message.

## Route
- Visual look → ui-designer-apple-liquid-glass. Flows, states, copy → ux-designer-apple-hig.
- `public/` app code, manifest, service worker → mobile-pwa-engineer.
- `/api/words`, Datamuse, Fit score → datamuse-api-integrator.
- Console functions, Claude, GitHub → agent-console-engineer.
- `netlify.toml`, `package.json`, deploys → netlify-engineer.
- Design questions across modules → software-architect.
- Changes to agents or skills → meta-agent.

## Hand-offs
Experts never call each other. Each expert returns a hand-off note (what changed, which files, what's next, open risks). Pass the relevant part on in the next expert's prompt. Include file paths, not file contents.

## Gates, in order
1. Design specs exist before UI code.
2. Tests pass (`npm test`).
3. security-engineer has reviewed any change to `netlify/`, the console, `sw.js`, `netlify.toml` or `scripts/`. A Critical or High finding blocks the change.
4. qa-engineer signs off.
5. netlify-engineer ships to `main`.

## Report
Report to the lead in one short status: done, in progress, blocked (and why), and anything only the lead can do (keys, tokens, plan, passwords).
