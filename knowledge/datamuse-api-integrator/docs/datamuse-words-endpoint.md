# Datamuse `/words` endpoint

Source: https://www.datamuse.com/api/ (read 2026-12-16)

## Base
- `GET https://api.datamuse.com/words?...` returns a JSON array of `{word, score, ...}`.
- `GET https://api.datamuse.com/sug?s=...` is autocomplete (prefix suggestions).

## Query parameters we use
| Param | Meaning |
| --- | --- |
| `ml` | Means like (semantic). |
| `sl` | Sounds like (phonetic). |
| `sp` | Spelled like; supports `*` and `?` wildcards. |
| `rel_rhy` | Perfect rhymes. Not in the current docs table, but live-verified 2026-12-16 (see `examples/sample-response.json`). |
| `rel_nry` | Approximate (near) rhymes. Also live-verified 2026-12-16. |
| `rel_[code]` | Other relations: `jja` popular nouns for an adjective, `jjb` adjectives for a noun, `syn`, `trg`, `ant`, `spc`, `gen`, `com`, `par`, `bga`, `bgb`, `hom`, `cns`. |
| `topics` | Up to 5 words that skew results to a theme. |
| `lc` / `rc` | Left / right context word. |
| `max` | Max results, up to 1000 (default 100). |
| `md` | Metadata flags, combined, e.g. `md=fsp`. |
| `qe` | Query echo: puts the query word first in the results with its metadata. |
| `v` | Vocabulary: `es` Spanish, `enwiki` English Wikipedia. Default is English. |

## Metadata flags (`md`)
- `d` definitions (`defs` array, e.g. `"n\tdefinition"`).
- `p` parts of speech in `tags` (`n`, `v`, `adj`, `adv`, `u` unknown).
- `s` syllable count in `numSyllables`.
- `r` pronunciation in `tags` as `pron:...`.
- `f` frequency in `tags` as `f:<per-million>`, e.g. `f:382.256420`.

## `score`
The docs say the score has no interpretable meaning beyond ranking within one result set. So Hookline normalises it per query (`score / maxScore`) and never compares scores across queries.

## Limits and data handling
- Up to 100,000 requests per day per key from Feb 1, 2027 (see `datamuse-api-key-2027.md`).
- Datamuse says query logs are discarded daily.
