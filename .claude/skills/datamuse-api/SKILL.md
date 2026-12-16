---
name: datamuse-api
description: "Using the Datamuse word API for Hookline: endpoints, parameters, metadata flags, rhyme relations, limits, attribution and the February 2027 API-key change. Use for anything that queries words."
user-invocable: false
---
# Datamuse API

Docs: https://www.datamuse.com/api/ · Details: `docs/01-use-case-and-scoring.md`

- `GET https://api.datamuse.com/words?...`. Constraints: `ml`, `sl`, `sp`, `rel_[code]`, `v`. Hints: `topics` (max 5), `lc`, `rc`. `max` ≤ 1000 (Hookline caps it at 100).
- `md` flags: `s` adds `numSyllables`; `p` adds part-of-speech tags (`n`, `v`, `adj`, `adv`, `u`); `f` adds the tag `f:<per-million>`; `r` adds `pron:`; `d` adds `defs`.
- Rhymes: `rel_rhy` (perfect) and `rel_nry` (near). They work (live-tested 2026-12-16) but are missing from the current docs table. If they return `[]`, fall back to `sl=` plus a suffix match `sp=*xyz`.
- `score` only ranks results within one response. Never display it or compare it across queries.
- Syllables for one word: `/words?sp=WORD&qe=sp&md=s&max=1`.
- Autocomplete: `/sug?s=prefix`.
- **From Feb 1, 2027, an API key is required (100k requests/day per key).** It's read from `DATAMUSE_API_KEY` in the `/api/words` function only. Check how the key is passed when it's issued; don't guess.
- Attribution: credit Datamuse on the About screen.
- **Never call Datamuse from the browser.** Always go through `/api/words`, which allow-lists parameters.
