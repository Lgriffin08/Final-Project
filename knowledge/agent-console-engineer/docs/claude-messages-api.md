# Claude Messages API

Sources:
- https://platform.claude.com/docs/en/api/messages
- https://platform.claude.com/docs/en/about-claude/models/overview
- The bundled `claude-api` skill reference (cached 2026-11-03)

- One endpoint: `POST https://api.anthropic.com/v1/messages`. Use the official SDK `@anthropic-ai/sdk` (`new Anthropic()` reads `ANTHROPIC_API_KEY`). Call it only from Netlify Functions.
- Request: `model`, `max_tokens`, `system`, `messages[{role, content}]`, optional `tools`, `tool_choice`, `thinking`, `output_config`.
- Default model: `claude-opus-5-5`. Frontmatter aliases map to `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`, `fable` → `claude-fable-5-2`. Use exact IDs; never add date suffixes.
- Claude Opus 5.5:
  - Thinking is adaptive and can't be turned off. `thinking: {type:"disabled"}` or `budget_tokens` returns 400.
  - Control depth with `output_config: {effort: "low"|"medium"|"high"|"xhigh"|"max"}`. The default is `medium`.
  - No assistant prefill.
  - Forced `tool_choice` (`any`/`tool`) returns 400. Use `auto` plus `strict: true` on tools.
- Always check `stop_reason` before reading `content`:
  - `end_turn`: done.
  - `tool_use`: run the tools.
  - `max_tokens`: truncated.
  - `pause_turn`: re-send to continue.
  - `refusal`: declined. Opt into `fallbacks: "default"` with beta `server-side-fallback-2026-07-01`.
- Errors: 400 invalid, 401 key, 429 rate limit (honour `retry-after`), 529/5xx overloaded (the SDK retries with backoff). Never log the key or the full prompt.
- Cost guard: Hookline keeps a daily call counter in Blobs (`DAILY_CLAUDE_CALL_CAP`) and refuses with 429 past the cap.
