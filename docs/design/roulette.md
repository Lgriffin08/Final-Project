# Rhyme Roulette

Owner: Wren. Built by Jun, scoring with Lex's `fit.js`. Story: A6.
Shared rules are in [flows.md](flows.md).

**Job to be done:** "Shake me out of a rut. Give me a word and a little
pressure, then tell me how I did."

## 1. Flow

```
Start ──Spin──▶ Round (seed word + timer + 2 lines) ──Score my couplet──▶ Result
  ▲                 │  Pause / +30 s / Timer off                            │
  │                 └─ timer hits 0 → "Time's up" (lines stay editable) ────┤
  └──────────────────────────── Spin again ◀─────────────────────────────────┘
```

## 2. Wireframes

### Start

```
┌──────────────────────────────────────────────┐
│ Roulette                             About ⓘ │  h1
├──────────────────────────────────────────────┤
│ Get a word. Write two lines.                 │
│ End line 2 on a rhyme for it.                │
│                                              │
│ Timer                        [ On  ●──── ]   │  switch, label "Timer (60 seconds)"
│                                              │
│            [  Spin a word  ]                 │  primary, large
├──────────────────────────────────────────────┤
│  Find    Count   Notebook   Roulette         │
└──────────────────────────────────────────────┘
```

### Round

```
┌──────────────────────────────────────────────┐
│ Roulette                             About ⓘ │
├──────────────────────────────────────────────┤
│ Your word                                    │
│ FIRE                                         │  h2, large; "1 syllable" below
│ 1 syllable                                   │
│                                              │
│ 0:47                                         │  timer (role=timer, not live)
│ [ Pause ]  [ +30 s ]  [ Timer off ]          │
│                                              │
│ Line 1                                       │  visible labels here
│ ┌────────────────────────────────────┐  7    │
│ │ Saw your smile across the wire     │       │
│ └────────────────────────────────────┘       │
│ Line 2 (end on a rhyme for “fire”)           │
│ ┌────────────────────────────────────┐  8    │
│ │ now my heart's a burning choir     │       │
│ └────────────────────────────────────┘       │
│                                              │
│ [ Score my couplet ]        [ New word ]     │
└──────────────────────────────────────────────┘
```

### Result

```
│ Your couplet ends on “choir”.                │  h2, receives focus
│ ★ 84 Strong                                  │  Fit badge, large
│ Perfect rhyme for “fire” · 2 syllables       │
│ (“fire” has 1)                               │
│                                              │
│ Other rhymes for “fire”: desire, higher, wire│  top 3 by Fit, as buttons → Find
│                                              │
│ [ Save to Notebook ]  [ Spin again ]         │
│ [ Edit lines ]                               │
```

## 3. Behaviour

- **Seed word:** chosen at random from a bundled list of common words
  (Jun/Lex own the list; it ships with the app so Spin works offline).
  When you tap Spin, the app fetches `rel_rhy`, `rel_nry` and the `sl`
  fallback for the seed straight away, so scoring is instant later.
- **Timer:** 60 s, counting down as `M:SS`.
  - `Pause` toggles to `Resume`. `+30 s` adds 30 seconds (no cap).
    `Timer off` removes the timer for this round and shows `Timer on`
    instead, which restarts it at 60 s.
  - The **Start screen switch** decides the default. It's remembered in
    `localStorage`. With the timer off, the round has no countdown at all.
  - The timer **pauses automatically** when the tab or app is hidden
    (`visibilitychange`) or a sheet opens, and shows `Paused` until the
    writer taps `Resume`.
  - **No timing trap (WCAG 2.2.1):** pause, extend and switch off are all
    available, and running out of time never removes or locks the lines.
- **Reduced motion:** with `prefers-reduced-motion`, the timer is digits
  only: no ring, no pulse, no colour flash at 10 s. Without it, Sable may
  add a ring that drains, but it must not flash more than 3 times a second.
- **Lines:** two line-editor fields ([count.md](count.md)) with syllable
  counts. Enter in line 1 moves to line 2. Enter in line 2 submits.
- **Scoring (A6):** take line 2's last word, strip punctuation and
  lower-case it. Score it with `fit.js` against the seed, using the
  pre-fetched result sets:
  - found in `rel_rhy` → rhymeQuality 1.0; in `rel_nry` → 0.6; in the `sl`
    fallback → 0.4. The other components come from that entry's fields, as
    in doc 01, with `wanted` = the seed's syllable count.
  - **not found in any set:** no number. Show `“plate” isn't a rhyme we
    know for “fire”.` plus the top 3 rhymes. (Open question Q2 for Lex.)
- **`Score my couplet`** with line 2 empty: the inline message
  `Write line 2 first. End it on a rhyme for “fire”.` and focus moves to
  line 2.
- **`New word`** during a round spins a new seed. If either line has text,
  it shows the toast `New word: “night”` with `Undo` (which brings back the
  old word and lines).
- **`Save to Notebook`** creates a song titled `Roulette: fire` with the two
  lines, then shows the toast `Saved to Notebook` with `Open`.
- **`Edit lines`** returns to the round with the lines intact and the timer
  stopped.

## 4. States

| State | What shows | Announced (polite) |
| --- | --- | --- |
| **Empty (Start)** | Start wireframe | none |
| **Loading (spinning)** | The word area shows `Picking a word…` for at most 300 ms (no animation with reduced motion). The rhyme sets load in the background; the round starts at once. | `Your word is fire. 60 seconds.` once the round starts (or `Your word is fire.` with the timer off) |
| **Round running** | Round wireframe | At 30 s left: `30 seconds left.` At 10 s: `10 seconds left.` Never every second. The timer element is `role="timer"` with `aria-live="off"`. |
| **Paused** | Digits show `Paused`, and the `Resume` button replaces `Pause` | `Timer paused.` / `Timer resumed.` |
| **Time's up** | Digits show `0:00` and the text `Time's up. Finish your lines and score when you're ready.` Lines stay editable. Buttons `Score my couplet`, `+30 s` | `Time's up.` |
| **Scoring** | Instant if the rhyme sets have loaded. If not: `Scoring…` on the button for up to 10 s | none |
| **Result** | Result wireframe; focus moves to its heading | (The heading gets focus, so it's read.) |
| **Not a rhyme** | `“plate” isn't a rhyme we know for “fire”.` + top 3 rhymes + `Edit lines`, `Spin again` | (focus on heading) |
| **Error** | The rhyme sets failed to load: on Score, `Couldn't check your rhyme.` / `Check your connection and try again.` + `Try again`. The lines are kept. | `Couldn't check your rhyme.` |
| **Offline** | Spin picks only seed words whose rhymes are already saved (cached). If none are: `Roulette needs a connection the first time.` / `Your songs and the syllable counter still work offline.` + `Open Notebook`. | `You're offline.` |

## 5. Copy

| Element | Text |
| --- | --- |
| h1 | `Roulette` |
| Intro | `Get a word. Write two lines. End line 2 on a rhyme for it.` |
| Timer switch | `Timer (60 seconds)` |
| Spin | `Spin a word` |
| Seed label | `Your word` |
| Timer controls | `Pause` / `Resume`, `+30 s` (accessible name `Add 30 seconds`), `Timer off` / `Timer on` |
| Line labels | `Line 1`, `Line 2 (end on a rhyme for “fire”)` |
| Submit | `Score my couplet` |
| Other actions | `New word`, `Save to Notebook`, `Spin again`, `Edit lines` |
| Result heading | `Your couplet ends on “choir”.` |
| Result detail | `Perfect rhyme for “fire”` / `Near rhyme for “fire”` / `Sounds close to “fire”`, then `· N syllables (“fire” has M)`, or `· N syllables, same as “fire”` |

## 6. Focus order

**Start:** `<h1>` → `About` → intro → `Timer` switch → `Spin a word` → tab bar.

**Round:** `<h1>` → `About` → `Your word` heading → `Pause` → `Add 30
seconds` → `Timer off` → Line 1 → Line 2 → `Score my couplet` → `New word`
→ tab bar. When a round starts, focus moves to the `Your word` heading.

**Result:** result heading (focused) → badge → other rhymes → `Save to
Notebook` → `Spin again` → `Edit lines` → tab bar.

## 7. Acceptance notes

| ID | Check |
| --- | --- |
| ROUL-01 | `Spin a word` shows a seed word and a timer starting at `1:00` (or `0:59` within a second). |
| ROUL-02 | `Pause` stops the countdown (the value is unchanged after 3 s), and `Resume` continues it. |
| ROUL-03 | `Add 30 seconds` adds 30 s to the remaining time. |
| ROUL-04 | `Timer off` removes the countdown; the round goes on with no time limit. The Start-screen switch set to off starts rounds with no timer. |
| ROUL-05 | When the timer reaches 0:00, the lines are still editable and `Score my couplet` still works. |
| ROUL-06 | With seed `heart` and the doc 01 fixtures stubbed, line 2 ending in `part.` (with the full stop) scores `91 Strong` (±1), the same as Find. |
| ROUL-07 | With `prefers-reduced-motion: reduce` emulated, the timer has no CSS animation or transition (check computed `animation-name` is `none`). |
| ROUL-08 | The timer isn't announced every second: the element has `aria-live="off"`, and the polite region gets text only at 30 s, 10 s and 0. |
| ROUL-09 | Hiding the page (`visibilitychange`) pauses the timer. |
| ROUL-10 | `Score my couplet` with an empty line 2 shows the inline message and focuses line 2. |
| ROUL-11 | `Save to Notebook` creates a song titled `Roulette: <seed>` holding both lines. |
| ROUL-12 | axe finds 0 violations on the Start, Round and Result states. |
