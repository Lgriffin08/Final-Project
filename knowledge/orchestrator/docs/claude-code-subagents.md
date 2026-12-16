# Claude Code subagents: what the orchestrator needs

Source: https://code.claude.com/docs/en/sub-agents (read 2026-12-16)

- A subagent is a Markdown file with YAML frontmatter in `.claude/agents/`. The body is its system prompt. It gets that prompt plus basic environment details, **not** the Claude Code system prompt and **not** the parent conversation. So every prompt you send an expert must carry all the context it needs: file paths, decisions, constraints.
- Only an agent with `Agent` in its `tools` can start subagents. When an agent runs as the main thread (`claude --agent orchestrator`), `Agent(type1, type2)` limits which types it may start. In a subagent definition the type list is ignored.
- Nesting: by default a subagent can start its own subagents up to three layers below the main conversation (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` changes this). At the depth limit, `Agent` is withheld.
  - **Observed in this project on 2026-12-16:** when Mira ran as a background subagent of a normal session, she did not get the `Agent` tool. So **run Mira as the main thread** (`claude --agent orchestrator`), or let the lead's session start the experts wave by wave.
- Several Agent calls in **one message** run in parallel. Background subagents report back when they finish; foreground ones block.
- A subagent starts in the main conversation's working directory. `cd` doesn't persist between its Bash calls. With `isolation: worktree` it works on its own git worktree.
- `model`: `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`. Unknown frontmatter fields are silently ignored. A file whose YAML doesn't parse is skipped, so validate YAML after every edit.
- `skills:` preloads each listed skill's full content into the subagent's context at start-up.
