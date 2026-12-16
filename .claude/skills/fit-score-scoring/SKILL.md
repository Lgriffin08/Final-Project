---
name: fit-score-scoring
description: "Hookline's Fit score (0-100) for ranking rhyme candidates: formula, weights, labels, fixtures and syllable counting. Use when changing scoring, ranking or its tests."
user-invocable: false
---
# Fit score

`public/src/lib/fit.js`: a pure function with no I/O. The spec is in `docs/01-use-case-and-scoring.md`.

```
fit = 100 * (0.35*rhymeQuality + 0.25*syllableMatch + 0.20*familiarity + 0.10*relevance + 0.10*posMatch)
rhymeQuality  = rel_rhy 1.0 | rel_nry 0.6 | sl fallback 0.4
syllableMatch = max(0, 1 - |numSyllables - wanted| / 3)
familiarity   = clamp(log10(f + 1) / log10(1001), 0, 1)      // f from tag "f:<n>"
relevance     = score / max(score in this result set)
posMatch      = first POS tag equal to the target's ? 1 : 0.5
```

- Labels: ≥80 "Strong", 50–79 "Good", <50 "Stretch". Always show the number **and** the label.
- Sort by fit, break ties by familiarity.
- Missing fields: no `numSyllables` → syllableMatch 0.5; no `f:` tag → familiarity 0.3; no POS tag → posMatch 0.5.
- **Fixtures (must stay green):** target "heart" (1 syllable, noun). "part" `{score:23055,numSyllables:1,tags:["n","v","adj","adv","f:382.256420"]}` from rel_rhy with max score 63035 → **≈ 91, Strong**. "impart" `{score:63035,numSyllables:2,tags:["v","f:2.140931"]}` → **≈ 70, Good**.
- Line syllables: the sum of per-word counts (cached lookups). Ignore punctuation. Hyphenated words count as separate words.
- Changing a weight needs the lead's or orchestrator's OK, plus updated fixtures and docs in the same change.
