---
name: claude-messages-api
description: "Calling the Claude API from Hookline's Netlify Functions: Messages API, streaming chat, manual tool loop, model mapping, thinking and effort, stop reasons and errors. Use when writing or reviewing agent-console code that talks to Claude."
user-invocable: false
---
# Claude Messages API (from Netlify Functions only)

SDK: `@anthropic-ai/sdk`. `new Anthropic()` reads `ANTHROPIC_API_KEY`. Never in the browser.

## Models
Agent `model` alias → API ID: `opus` → `claude-opus-5-5` (default, also used for `inherit` or missing), `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`, `fable` → `claude-fable-5-2`. Reject unknown values at build time.

## Chat (streaming, within 60 s)
```ts
const stream = client.messages.stream({ model, max_tokens: 8000, system: agent.systemPrompt,
  messages, thinking: { type: "adaptive" }, output_config: { effort: "low" } });
for await (const ev of stream) if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") write(ev.delta.text);
const final = await stream.finalMessage();
```

## Rules for current models
- Opus 5.5: thinking can't be disabled (`disabled` or `budget_tokens` → 400). Effort **defaults to `medium`**, so set it explicitly: `low` for chat, `high` for code proposals.
- **No assistant prefill** (400). **No forced `tool_choice` `any`/`tool`** on Opus 5.5 or Sonnet 5.5 (400). Use `auto`, `strict: true` tools, and a prompt instruction.
- **Check `stop_reason` before using content:** `end_turn`, `tool_use` (run tools), `max_tokens` (offer "continue"), `pause_turn` (resend to continue), `refusal` (show a polite message and never run that turn's tools).
- Refusal fallback for Opus 5.5 and Sonnet 5.5: `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`, on `client.beta.messages`.
- Errors: catch typed classes most-specific first (`Anthropic.RateLimitError`, `Anthropic.APIError`). The SDK already retries twice, so don't add a loop.

## Proposal job (manual tool loop, in a background function)
Tools: `read_file`, `list_files`, `propose_change` (`strict: true`, `additionalProperties: false`). Loop while `stop_reason === "tool_use"`. Return **all** tool results in one user message. Parse inputs with `JSON.parse`, then validate them against the schema **and** the path allow-list before running anything. At most 15 rounds, and stop at about 13 min.

## Prompt-injection boundary
The system prompt comes only from the server-side agent file. User text and file contents are data, never `system`. Cap history at 20 turns and each message at 8 KB.
