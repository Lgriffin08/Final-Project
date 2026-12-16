# Subagent file format

Source: https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields (read 2026-12-16)

- File: `.claude/agents/<anything>.md` (scanned recursively; identity comes from `name`, not the path).
- Required: `name` (lowercase letters and hyphens), `description` (when Claude should delegate to it).
- Optional fields (camelCase): `tools`, `disallowedTools`, `model` (`sonnet`/`opus`/`haiku`/`fable`/full ID/`inherit`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation` (`worktree`), `color`, `initialPrompt`.
- `tools` omitted = inherits all tools. List them for least privilege.
- `skills`: full skill content is preloaded at start-up. Skills with `disable-model-invocation: true` can't be preloaded.
- Unknown fields are silently ignored, so a typo means the setting simply doesn't apply.
- If the YAML doesn't parse, **the file is skipped**. A description containing `: ` must be quoted. Hookline generates quoted descriptions with `json.dumps`.
- The body is the whole system prompt. The subagent does not see CLAUDE.md conversation context, so put the rules it needs in the body or in knowledge files it reads.
