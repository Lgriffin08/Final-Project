---
name: agent-design
description: "Writes and improves Claude Code subagent and skill files for the Hookline team: frontmatter, personas, least-privilege tools, skills wiring. Use when adding, changing or reviewing anything in .claude/agents or .claude/skills."
user-invocable: false
---
# Agent and skill design

## Subagent file (`.claude/agents/<name>.md`)
- The frontmatter must start on line 1. Required: `name` (kebab-case, no `:`) and `description` (say *when* to delegate). Common optional fields: `tools`, `model` (`opus`, `sonnet`, `haiku`, `fable`, a full ID or `inherit`), `skills` (a list, preloaded in full at startup, max 32), `color`, `effort`, `maxTurns`.
- Field names must match exactly (camelCase). Claude Code silently ignores unknown fields.
- The body is the system prompt. Hookline convention: start with `## Personality` (one paragraph; the Agent Console shows it), then `## Role`, `## Responsibilities`, `## Hand-off`, `## Rules`.
- **Least privilege:** give only the tools the role needs. Only the orchestrator gets `Agent`. All other agents leave it out, so hand-offs go through the orchestrator.

## Skill file (`.claude/skills/<name>/SKILL.md`)
- `description` goes first and says what the skill is and when to use it. Use `user-invocable: false` for background knowledge.
- **Never set `disable-model-invocation: true` on a skill an agent preloads.** Preloading fails for those skills.
- Keep it concise: each preloaded skill is injected in full, so every line costs tokens on every run. State rules, not essays. Link to `docs/` for depth.

## Improve
After a run goes badly, find the cause (missing knowledge → edit a skill; wrong owner → edit the descriptions; too much access → trim `tools`). Make one change at a time. Record why in the commit message. Keep `docs/expert-roster.md` and the `CLAUDE.md` routing table in sync.

## Validate
Run `claude plugin validate .claude/agents` where available. Otherwise check that the YAML parses and that every name listed in `skills:` exists as `.claude/skills/<name>/SKILL.md`.
