# 01 — Use case and scoring

## The app: **Hookline**, a rhyme and lyric helper for songwriters

Hookline is a mobile-first PWA for writing song lyrics on your phone. It is
built on the free [Datamuse API](https://www.datamuse.com/api/). The API
directory at <https://mcp-api.netlify.app/> lists Datamuse as "Find rhymes,
synonyms, and words that sound or mean alike" and gives **"Rhyme helper for
lyrics"** as its first build idea, so the use case comes straight from the
source.

### Core features (MVP)

| Feature | What the user does | Datamuse call |
| --- | --- | --- |
| **Rhyme finder** | Types a word and gets perfect rhymes, then near rhymes, ranked by a *Fit score* (below) | `/words?rel_rhy=WORD&md=fsp&max=50` and `/words?rel_nry=WORD&md=fsp&max=50` |
| **Theme steering** | Adds a song theme ("summer, heartbreak") to push rhymes toward it | add `&topics=summer,heartbreak` (max 5 words) |
| **Syllable counter** | Each lyric line shows its syllable count, so verses scan | `/words?sp=WORD&qe=sp&md=s&max=1` per new word (cached) |
| **Word swap** | Long-presses a word to see synonyms with the same syllable count | `/words?ml=WORD&md=s&max=30`, filtered client-side |
| **Lyric notebook** | Saves songs on the device and works offline | none: localStorage or IndexedDB |
| **Rhyme Roulette** (fun mode) | Gets a random seed word and 60 s to write a couplet; scores it with the same Fit logic | `/words?rel_rhy=...` |

### Verified API facts

All facts below come from the official docs at <https://www.datamuse.com/api/>,
read on 2026-12-16, unless marked as a live test.

- Endpoints: `/words` (constraints `ml`, `sl`, `sp`, `rel_[code]`, `v`, hints
  `topics`, `lc`, `rc`, plus `max` ≤ 1000 and `md` metadata flags) and `/sug`
  (autocomplete).
- Metadata flags: `d` (definitions), `p` (part of speech, added to `tags`),
  `s` (`numSyllables`), `r` (pronunciation, added to `tags` as `pron:`; add
  `&ipa=1` for IPA), `f` (frequency per million words, added to `tags` as
  `f:`).
- **`score` "has no interpretable meaning, other than as a way to rank the
  results."** Don't show it raw or compare it across queries. Normalize it
  within one result set (see the formula).
- **Rhyme relations:** the current docs table no longer lists `rel_rhy`
  (perfect rhymes) or `rel_nry` (near rhymes). A **live test on 2026-12-16
  confirmed both still work.** For example, `rel_rhy=heart&md=fsp` returns
  `impart, tart, part, dart, smart, start, sweetheart, depart` with
  `numSyllables` and `tags` such as `["n","v","adj","adv","f:382.256420"]`.
  Because they are undocumented, the app must handle an empty `[]`
  gracefully and fall back to `sl=` (sounds like) plus a suffix match via
  `sp=*art`.
- Hosts: `https://api.datamuse.com/words` and `/sug`.
- Privacy: the servers keep a daily query log and discard it at the end of
  the day.
- Attribution: "If you use the API within a publicly available app, kindly
  acknowledge the Datamuse API within your app's documentation." Put a
  credit on the About screen and in the README.

### ⚠️ Risk: an API key becomes required on **February 1, 2027**

The docs say: *"starting February 1, 2027, an API key will be required in all
requests, and access will be limited to 100,000 requests per day per API
key."* That is about six weeks after this research. Until then, up to
100,000 requests a day are free without a key. The directory still says
"No key", which is out of date.

What to do about it:

1. **Request a key now** through the Datamuse feedback form
   (<https://www.onelook.com/?c=about&sel=api#feedback>) with a description of
   Hookline. That is a task for the user; agents can't do it.
2. **Call Datamuse only through our own Netlify Function**
   (`/api/words`), not from the browser. When the key arrives it goes in a
   `DATAMUSE_API_KEY` environment variable and no client code changes. The
   docs don't yet say how the key is sent (header or query parameter), so
   don't guess. Check the docs when the key is issued.
3. **Cache aggressively** to stay far below 100k a day: CDN cache headers on
   the function response (rhymes for a word rarely change), plus the service
   worker's runtime cache and an in-memory LRU on the client.

## The "Fit score" (0–100)

> **Note on the brief:** the research brief asked how to score a *"beach
> day"* from the API fields. That phrase comes from a weather or tide app
> and doesn't apply to a word API or a music app. The equivalent question
> here is **how to score how well a candidate word fits the lyric line
> you're writing.** That is what this section answers. If a beach-day score
> really was intended, it needs a different API, such as weather or marine
> data, and is out of scope.

For each candidate word `w`, given the target word `t`, the line's target
syllable count, and the user's theme:

```
fit = 100 * ( 0.35 * rhymeQuality
            + 0.25 * syllableMatch
            + 0.20 * familiarity
            + 0.10 * relevance
            + 0.10 * posMatch )
```

| Component | Source field | Formula | Why |
| --- | --- | --- | --- |
| `rhymeQuality` | which query returned it | `1.0` if it came from `rel_rhy` (perfect), `0.6` from `rel_nry` (near), `0.4` from the `sl` fallback | Perfect rhymes land harder in a chorus, but near rhymes are legitimate in modern songwriting |
| `syllableMatch` | `numSyllables` (`md=s`) | `max(0, 1 - abs(numSyllables - wanted) / 3)`, where `wanted` defaults to the target word's syllable count | Keeps the meter. Docs note the count can be ambiguous and is a "best guess" |
| `familiarity` | `tags` entry `f:<per-million>` (`md=f`) | `clamp(log10(f + 1) / log10(1001), 0, 1)` | Listeners need to recognise the word. Log scale because frequency is Zipf-distributed ("part" 382/M vs "tart" 0.9/M) |
| `relevance` | `score` (`md` not needed) | `score / maxScoreInThisResultSet` | The docs say `score` only ranks, so normalize within the set. With `topics=` set, the ranking already reflects the theme |
| `posMatch` | `tags` `n`/`v`/`adj`/`adv` (`md=p`) | `1` if the candidate's first (most popular) tag equals the target's, else `0.5` | Swapping a noun for a noun keeps the grammar intact |

Display: show the score as a 0–100 badge with a text label (≥80 "Strong",
50–79 "Good", <50 "Stretch"). Never rely on colour alone (see doc 05). Sort by
`fit`, and break ties by `familiarity`.

The scoring function must be a **pure function in its own module**
(`src/lib/fit.js`) with unit tests. The weights are tuning knobs. The
Product agent may adjust them, but every change needs a test update.

**Worked example** (target "heart", 1 syllable, noun):
"part" → perfect (1.0), 1 syllable (1.0), f=382 (≈0.86), relevance
23055/63035 ≈ 0.37, noun (1.0) → **≈ 91, Strong**. "impart" → perfect (1.0),
2 syllables (0.67), f=2.1 (≈0.17), relevance 1.0, verb (0.5) → **≈ 70,
Good**. So the familiar one-syllable word beats the API's top-ranked result.
That's the point of the score. Use these two cases as unit-test fixtures
(field values from the 2026-12-16 live response).

## Non-goals

- No audio playback, streaming or melody generation (no licensing burden,
  no keys).
- No lyrics database or copyrighted lyrics. Users write their own.
- No accounts. Songs stay on the device (an export/import JSON file is a
  stretch goal).
