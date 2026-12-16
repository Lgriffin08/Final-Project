# Skills format

Source: https://code.claude.com/docs/en/skills (read 2026-12-16)

- Project skill: `.claude/skills/<name>/SKILL.md`, YAML frontmatter plus Markdown instructions. Supporting files can sit next to it.
- Field names are lowercase-hyphenated (except `when_to_use`).
- `description` is recommended: put the key use case first. `description` + `when_to_use` together are truncated at **1,536 characters** in the listing.
- `user-invocable: false` hides it from the `/` menu but Claude can still use it.
- `disable-model-invocation: true`: only the user can trigger it. It can't be preloaded into subagents. **Don't set it on Hookline team skills.**
- `allowed-tools`, `context: fork` (run in its own subagent), `agent`, `paths` (auto-activate for matching files) are optional.
- Keep SKILL.md concise. Move long reference material to supporting files.
