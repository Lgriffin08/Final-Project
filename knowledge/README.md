# Agent knowledge

There is one folder per agent in `.claude/agents/`. Each has `docs/` (notes taken from official documentation, each with its source link and the date read) and `examples/` (small worked examples that show what good looks like). Every agent file has a "Before you answer" section: read your folder first and trust it over memory.

The brief asked for open-meteo notes for the API integration expert. Hookline uses Datamuse, not weather data, so `datamuse-api-integrator/` covers Datamuse.

## Runnable examples (all passed on 2026-12-16, Node 22, preinstalled Chromium)
| Folder | Command (run inside `examples/`) | Result |
| --- | --- | --- |
| datamuse-api-integrator | `node fit-score.mjs` · `node build-query.mjs` | part 90.88 Strong, impart 69.98 Good; query validation OK |
| security-engineer | `node scrypt-password.mjs` · `node signed-session.mjs` · `node path-allowlist.mjs` | scrypt N=2^17 OK; forged/expired cookies rejected; 15 path attacks handled |
| agent-console-engineer | `node tool-loop.mjs` · `node single-commit.mjs` | 3-turn loop, proposal pending, nothing committed; 2 files in 1 commit, conflict detected |
| mobile-pwa-engineer | `node check-manifest.mjs manifest.webmanifest` · `node sw-routing.test.mjs` | manifest installable; console/auth never cached |
| netlify-engineer | `node hello.test.mjs` · `node smoke-check.mjs --self-test` | function 200/400 with own headers; 6 smoke checks pass |
| qa-engineer | `node route-stub.spec.mjs` · `node --test unit-example.test.mjs` | Playwright stub on Pixel 7 + offline OK; 3/3 unit tests |
| ui-designer-apple-liquid-glass | `node contrast-check.mjs` | glass tint 7.18:1 worst case (AA pass) |
| product-manager | `node lint-feature.mjs story-find-rhymes.feature` | feature well-formed |
| meta-agent | `python3 knowledge/meta-agent/examples/validate_agents.py` (repo root) | 16 agents, 20 skills OK |

The first-team folders (ux-designer, frontend-engineer, backend-engineer, devops-engineer) are copies of their roster counterparts' folders; their copied examples were re-run.
