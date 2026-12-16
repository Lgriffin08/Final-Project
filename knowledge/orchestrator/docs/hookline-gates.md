# Hookline gates and ownership

Sources: /CLAUDE.md, /docs/expert-roster.md, /docs/decisions.md (this repo)

Gates, in order:
1. Design specs exist before UI code (Wren's flows, then Sable's tokens).
2. `npm test` is green.
3. Rook reviews any change to `netlify/`, the console, `public/sw.js`, `netlify.toml`, `scripts/` or `.claude/`. A Critical or High finding blocks the change.
4. Pia signs off against the acceptance criteria in `docs/backlog.md`.
5. Sol ships to `main` (Netlify deploys every push to `main`, D4) and runs smoke checks.

One owner per file area. Route fixes back to the owner; never fix another expert's file yourself.

Limits to repeat in every expert prompt:
- Never run `playwright install`. Chromium is preinstalled.
- No real Claude, GitHub or Datamuse calls in tests.
- Build scripts never read secret env vars (Free plan, D5).
- Experts don't commit or push. The lead's session does.
