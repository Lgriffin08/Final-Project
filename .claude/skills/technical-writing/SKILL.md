---
name: technical-writing
description: "Writing Hookline's docs: clear Markdown in docs/, decision records, runbooks, hand-off notes and the lead's to-do lists. Use whenever producing or updating documentation or a hand-off."
user-invocable: false
---
# Technical writing

- Audience first: the lead (non-specialist) or another agent. Lead with the answer, then details.
- Put docs in `docs/` with stable filenames. Update `docs/README.md` when adding one.
- Decisions by the lead go in `docs/decisions.md` (ID, date, decision, consequences). Technical choices go in `docs/adr/`.
- Use plain words and short sentences. Use tables for comparisons. Give exact commands in fenced code blocks. Use real paths.
- Cite sources with links and the date read. Mark anything unverified as unverified.
- **Hand-off note** (every expert ends with one): what changed (file list), how it was verified, what's next and for whom, open risks or questions, and lead-only tasks.
- Never put secrets, tokens or personal data in docs.
