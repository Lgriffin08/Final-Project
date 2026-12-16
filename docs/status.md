# Status

Owner: orchestrator (Mira). Updated 2026-12-16.

## Release 1: blocked at wave 1

**Blocker:** the orchestrator ran as a subagent without the `Agent` tool, so
it could not start the experts. Subagents can't spawn subagents in this
environment. Restart the run in one of two ways:

1. Run the orchestrator as the main agent: `claude --agent orchestrator`.
2. Or the main session starts the experts directly, wave by wave, using the
   plan in [backlog.md](backlog.md).

## Done
- `docs/backlog.md`: release 1 stories with Given/When/Then criteria and the wave plan.

## In progress
- Nothing. Wave 1 (Wren, Ada, Sol, Lex) is ready to start in parallel.

## Not started
- Waves 2 to 5 (see [backlog.md](backlog.md)).

## Open issue for the meta-agent (Kit)
- `CLAUDE.md` says "Subagents can spawn their own subagents up to three
  levels deep by default". That didn't hold here: the orchestrator, started
  as a subagent, had no `Agent` tool. Correct the text so it says to run the
  orchestrator as the main agent.

## Lead-only tasks (unchanged until release 1 ships)
- Claude API key in `ANTHROPIC_API_KEY`.
- GitHub fine-grained PAT (this repo only, Contents read and write, with an expiry) in `GITHUB_TOKEN` (D6).
- Console password: run `npm run hash-password`, put the hash in `CONSOLE_PASSWORD_HASH`.
- `SESSION_SECRET`: at least 32 random bytes.
- `DAILY_CLAUDE_CALL_CAP`, for example `200`.
- Connect the repo to Netlify (Free plan, D5).
- Request a Datamuse API key before Feb 1 2027 and set `DATAMUSE_API_KEY`.
