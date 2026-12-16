# Streaming and tool use

Sources:
- https://platform.claude.com/docs/en/build-with-claude/streaming
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- Bundled `claude-api` skill: typescript/claude-api/streaming.md and tool-use.md

Streaming (TypeScript SDK):
```ts
const stream = client.messages.stream({ model: "claude-opus-5-5", max_tokens: 8000, system, messages });
for await (const ev of stream) {
  if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") write(ev.delta.text);
}
const final = await stream.finalMessage(); // inspect final.stop_reason
```
- Events: `message_start`, `content_block_start`, `content_block_delta` (`text_delta`, `input_json_delta`, `thinking_delta`), `content_block_stop`, `message_delta` (stop_reason, usage), `message_stop`.
- A Netlify streaming response has a 60 s / 20 MB cap. Chat replies stream there. Long proposal jobs go to a background function.
- Thinking text is omitted by default on Opus 5.5. Set `thinking: {type:"adaptive", display:"summarized"}` to show a summary.

Manual tool loop (needed for human approval):
1. Send `tools: [{name, description, input_schema, strict: true}]`.
2. If `stop_reason === "tool_use"`, push the assistant `content` unchanged, run each `tool_use` block, and push one user message with `tool_result` blocks (`tool_use_id`, `content`, `is_error` when it failed).
3. Repeat until `end_turn`. Cap the turns (e.g. 8).
- Validate every tool input against its schema before running it. Tool inputs are untrusted model output.
- Hookline's tools: `read_file(path)` and `list_files(dir)` (read-only, allow-listed); `propose_change({summary, files[{path, content}]})` only **records** a proposal in Blobs. Nothing writes to GitHub until a human approves.
