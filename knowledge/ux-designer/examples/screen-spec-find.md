# Screen spec: Find (rhymes) — example

**Goal:** a songwriter types a word and gets rhymes ranked by how well they fit the line.

## Layout (top → bottom)
1. Top bar (glass): title "Find".
2. Search field, label "Word to rhyme", placeholder "heart". The keyboard's Search key submits.
3. Segmented control: **Perfect · Near · Sounds like** (default Perfect).
4. Syllables stepper "Syllables: 1" (1-8, "Any" by default).
5. Results list (solid surface). Each row shows the word, a syllable count and a Fit chip ("91 Strong"). A tap opens a sheet with Add to notebook / Copy.
6. "Powered by Datamuse" link under the list.
7. Tab bar (glass): **Find** (selected) · Count · Notebook · Roulette.

## States
| State | What shows | Copy |
| --- | --- | --- |
| Empty | Illustration + hint | "Type a word to find rhymes that fit your line." |
| Loading | 6 skeleton rows; field stays editable | (screen reader: "Finding rhymes…") |
| Results | List sorted by Fit | Chip: "91 Strong" / "70 Good" / "42 Stretch" |
| Fallback | Results + inline note | "No perfect rhymes — showing words that sound close." |
| No results | Message + suggestion | "Nothing found for 'orange'. Try Near rhymes." [Try Near] |
| Error | Inline banner + Retry | "Couldn't reach the word service. Try again." [Retry] |
| Offline | Banner; cached words still searchable | "You're offline. Recent words still work." |
| Rate limited | Banner | "Too many searches. Wait a moment and try again." |

## Accessibility
- Results are in a list with an `aria-live="polite"` count ("12 rhymes").
- The Fit chip's accessible name is "Fit 91, strong", so it isn't colour-only.
- Every target is at least 44×44. Visible focus. Order: field → mode → syllables → results.

## Acceptance checks (for Pia)
- Given "heart" with Perfect mode, when results load, then "part" appears above "impart" with the chip "91 Strong".
- Given the API returns 502, then the error banner with Retry shows and the field keeps its text.
- Given offline mode and a cached "heart" query, then the results show along with the offline banner.
