---
name: syllable-rules
description: "Hookline's syllable-counting heuristic and its edge cases (silent e, -le endings, diphthongs). Use when changing the syllable counter or its tests."
user-invocable: false
---

# Syllable rules

1. Lower-case and strip non-letters.
2. Count vowel groups (`[aeiouy]+`).
3. Subtract 1 for a final silent `e`, but not `-le` after a consonant ("ta-ble").
4. Minimum 1.
5. Datamuse `numSyllables` (md=s) wins over the heuristic when present.

Test cases: heart 1, impart 2, table 2, poetry 3, fire 1 (heuristic; accept 1 or 2).

<!-- Why it's good: description leads with what and when, well under 1,536 chars; short, testable rules. -->
