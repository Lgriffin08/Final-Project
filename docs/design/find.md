# Find tab: rhyme finder

Owner: Wren. Built by Jun (screen) on Lex's `datamuse.js` and `fit.js`.
Stories: A1, A3 (and the Add-to-line link to A4/A5). Shared rules are in
[flows.md](flows.md).

**Job to be done:** "I've got a line ending in *heart*. Give me words that
land, and tell me which ones fit best."

## 1. Wireframe (results state, 390 px wide)

```
┌──────────────────────────────────────────────┐
│ Find                                 About ⓘ │  h1 "Find"
├──────────────────────────────────────────────┤
│ Word to rhyme                                │  <label>
│ ┌──────────────────────────────┐ ┌─────────┐ │
│ │ heart                     ⊗  │ │ Find    │ │  input type=search, enterkeyhint=search
│ └──────────────────────────────┘ │ rhymes  │ │  primary button
│                                  └─────────┘ │
│ [ Theme ▾ ]   Theme: summer, heartbreak  ✕   │  disclosure + active theme chip
├──────────────────────────────────────────────┤
│ 24 rhymes for “heart”                        │  visible summary (also live)
│                                              │
│ PERFECT RHYMES                               │  h2
│ ┌──────────────────────────────────────────┐ │
│ │ part        1 syllable   ★ 91 Strong  [+]│ │  row = button (opens Word sheet)
│ │ start       1 syllable   ★ 88 Strong  [+]│ │  [+] = "Add part to line"
│ │ impart      2 syllables  ◐ 70 Good    [+]│ │
│ │ …                                        │ │
│ └──────────────────────────────────────────┘ │
│ NEAR RHYMES                                  │  h2
│ │ hard        1 syllable   ◐ 66 Good    [+]│ │
│ │ harp        1 syllable   ◌ 44 Stretch [+]│ │
│                                              │
│ Rhymes and word data from the Datamuse API   │  small credit, links to About
├──────────────────────────────────────────────┤
│  Find    Count   Notebook   Roulette         │  tab bar
└──────────────────────────────────────────────┘
```

Badge icons above are placeholders. Sable draws original ones. Strong,
Good and Stretch must differ in **shape** as well as colour.

## 2. Behaviour

- **Search runs on submit only:** the `Find rhymes` button, Enter or the
  keyboard's Search key. There's no search-as-you-type, which saves API
  calls and avoids results jumping around while typing.
- **Input rules:** letters, spaces, apostrophes and hyphens, 1 to 40
  characters, trimmed and lower-cased before sending. Anything else shows
  an inline message and sends nothing.
- **Queries** (Lex's `datamuse.js`, same-origin `/api/words` only):
  `rel_rhy` and `rel_nry` in parallel, both with `md=fsp&max=50`, plus
  `topics=` when a theme is set. If `rel_rhy` returns `[]`, run the fallback
  (`sl=` plus `sp=*<suffix>`), as in A1.
- **Ordering:** sections in this order: Perfect rhymes, Near rhymes,
  Sounds like. Within a section, sort by Fit, with ties broken by
  familiarity (doc 01). A word that appears in both perfect and near shows
  only under Perfect.
- **Row:** word, syllable count, Fit badge, and an `Add` icon button.
  Tapping the row (not the Add button) opens the Word sheet (§5).
- **Add to line:** appends the word to the end of the **active line**:
  the line focused most recently in the Count draft or in the open song.
  If there's no active line, it adds a new line to the Count draft. A
  toast confirms (§4 copy) with `Undo`. Focus stays on the Add button.
- **The URL** updates to `#/find?q=heart`, so Back returns to the previous
  search and a shared link reruns it.
- **Recent searches:** the last 5 words searched are kept in
  `localStorage` and shown in the empty state. They're useful offline,
  because the service worker has their results.

### Theme (A3)

- The `Theme` button toggles a field below it (`aria-expanded`,
  `aria-controls`). Label: `Song theme (optional)`. Placeholder:
  `summer, heartbreak`. Helper text: `Up to 5 words, separated by commas.`
- On search, the theme is split on commas or spaces into words. If there
  are more than 5, show the inline message `Only the first 5 theme words
  are used.` and send the first 5.
- An active theme shows as a chip, `Theme: summer, heartbreak`, with a
  `Clear theme` button (✕). The theme is kept for the session
  (`sessionStorage`) and applies to every search until cleared.
- Changing the theme doesn't rerun the search automatically. The button
  label stays `Find rhymes`.

## 3. States

| State | Trigger | What shows | Live region text |
| --- | --- | --- | --- |
| **Empty** | No search yet in this session | Prompt and examples (below) | none |
| **Loading** | Search submitted | 6 skeleton rows under a "Perfect rhymes" heading skeleton. The `Find rhymes` button stays enabled; submitting again cancels the old request. After 8 s: `Still looking…` | `Finding rhymes for heart…` |
| **Results** | One or more words returned | Sections as in the wireframe | `24 rhymes for heart, best: part, 91 Strong` |
| **Fallback results** | `rel_rhy` was empty and the fallback returned words | A notice above the list: `No exact rhymes for “orange”. These sound close.` One section, `Sounds like`; each row has the secondary text `Sounds like` | `6 rhymes for orange, best: door hinge, 48 Stretch. No exact rhymes, showing words that sound close.` |
| **No results** | Everything returned `[]` | `No rhymes for “xyzzy”.` / `Check the spelling, or try a word with a similar sound.` Buttons: `Clear search`, plus the example chips | `No rhymes for xyzzy.` |
| **Input error** | Invalid characters, empty or too long | Inline under the field: `Type a word using letters only.` / `Type a word first.` / `Keep it under 40 characters.` Focus stays in the field | none (the message is linked with `aria-describedby`, and the field gets `aria-invalid="true"`) |
| **Error** | Network failure, 5xx or 502 | `Couldn't reach the rhyme service.` / `Check your connection and try again.` Buttons: `Try again`. Earlier results, if any, are cleared so they aren't mistaken for the new word | `Couldn't reach the rhyme service.` |
| **Rate-limited** | 429 | `That's a lot of searches in a minute.` / `Wait a moment, then try again.` Button: `Try again` | same as the first line |
| **Offline, saved** | `navigator.onLine` is false and the response came from the service-worker cache | Normal results, plus a note above them: `You're offline. These are saved results.` | `24 rhymes for heart, best: part, 91 Strong. Saved results.` |
| **Offline, not saved** | Offline and no cached response | `You're offline, and “heart” isn't saved yet.` / `Rhymes you've looked up before still work, and so do your songs.` Shows the recent searches, then buttons `Open Notebook` and `Try again` | `You're offline. Heart isn't saved yet.` |

### Empty state wireframe

```
│ Find a rhyme that fits your line.            │
│ Type the last word of your line, like:       │
│  [ heart ]  [ night ]  [ fire ]              │  example chips = buttons, run a search
│                                              │
│ Recent                                       │  only when there are recent searches
│  [ moon ]  [ away ]                          │
```

## 4. Copy

| Element | Text |
| --- | --- |
| h1 | `Find` |
| Search label | `Word to rhyme` |
| Search placeholder | `heart` |
| Primary button | `Find rhymes` |
| Clear field button (⊗) | accessible name `Clear word` |
| Theme toggle | `Theme` (aria-expanded) |
| Theme field label | `Song theme (optional)` |
| Theme helper | `Up to 5 words, separated by commas.` |
| Theme over limit | `Only the first 5 theme words are used.` |
| Theme chip | `Theme: summer, heartbreak`; clear button `Clear theme` |
| Section headings | `Perfect rhymes`, `Near rhymes`, `Sounds like` |
| Visible summary | `24 rhymes for “heart”` (singular: `1 rhyme for “heart”`) |
| Row accessible name | `part, 1 syllable, Fit 91, Strong` |
| Add button accessible name | `Add part to line` |
| Add toast | `Added “part” to line 3` + `Undo`. In a song: `Added “part” to line 3 of Summer nights`. New line: `Added “part” to a new line in Count` |
| Credit | `Rhymes and word data from the Datamuse API` (links to About) |

## 5. Word sheet

Opens when a result row is tapped. Half-height sheet.

```
┌──────────────────────────────────────────────┐
│               ───                     Close  │
│ part                                         │  h2 (sheet heading)
│ ★ 91 Strong · 1 syllable · noun              │
│                                              │
│ Why it fits                                  │  h3
│  Rhyme          Perfect rhyme                │
│  Syllables      1, same as “heart”           │
│  Familiar       Very common word             │
│  Theme          Close to your theme          │  only if a theme is set
│  Word type      Noun, same as “heart”        │
│                                              │
│ [ Add to line ]  [ Copy ]                    │
│ [ Find rhymes for “part” ]                   │
└──────────────────────────────────────────────┘
```

- "Why it fits" turns the Fit components into words. Don't show raw
  weights or the Datamuse score. Mapping (Lex can tune the cut-offs):
  - rhymeQuality: 1.0 → `Perfect rhyme`, 0.6 → `Near rhyme`, 0.4 →
    `Sounds close`.
  - syllableMatch: 1 → `N, same as “heart”`, otherwise
    `N (“heart” has M)`.
  - familiarity: ≥ 0.7 `Very common word`, ≥ 0.4 `Common word`, otherwise
    `Rare word`.
  - relevance (only with a theme): ≥ 0.6 `Close to your theme`, otherwise
    `Loosely linked to your theme`.
  - posMatch: 1 → `Noun, same as “heart”`, 0.5 → `Verb (“heart” is a
    noun)`.
- `Copy` copies the word and shows the toast `Copied “part”`.
- `Find rhymes for “part”` closes the sheet and runs a new search. Focus
  goes to the summary heading.

## 6. Focus order

1. `<h1>` Find (receives focus on route change)
2. `About` button
3. iOS or Android install hint, if shown ([system.md](system.md))
4. `Word to rhyme` field → `Clear word` → `Find rhymes`
5. `Theme` toggle → (theme field, when open) → `Clear theme`
6. Visible summary / notices
7. Result rows in order. Each row: the row button, then its `Add` button
8. Credit link
9. Tab bar

## 7. Acceptance notes

| ID | Check |
| --- | --- |
| FIND-01 | Type `heart` and press Enter: the Perfect rhymes heading comes before Near rhymes, and every row shows a number from 0 to 100 **and** one of the labels `Strong`, `Good` or `Stretch`. |
| FIND-02 | With the doc 01 fixtures stubbed, `part` shows `91 Strong` and appears above `impart`, which shows `70 Good` (±1 on the number). |
| FIND-03 | The `aria-live="polite"` region's text matches `/^\d+ rhymes? for heart, best: \w+/` after results load. Focus stays where it was. |
| FIND-04 | Stub `rel_rhy` → `[]`: the fallback notice shows, rows have the secondary text `Sounds like`, and the live text includes `No exact rhymes`. |
| FIND-05 | All network requests from this tab go to same-origin `/api/words`. No request to `datamuse.com`. |
| FIND-06 | Six theme words → the inline message `Only the first 5 theme words are used.` shows, and the request has exactly 5 words in `topics`. Reload the tab within the session → the theme chip is still there. |
| FIND-07 | Loading shows skeleton rows with `aria-busy="true"`, not a full-screen spinner. |
| FIND-08 | Stub a 502: `Couldn't reach the rhyme service.` and a `Try again` button show. Tapping it repeats the same search. The typed word is kept. |
| FIND-09 | Stub a 429: the rate-limit copy shows. |
| FIND-10 | Submit `h3@rt`: the inline error shows, the field has `aria-invalid="true"`, and no request is sent. |
| FIND-11 | Offline with a cached `heart` lookup: results show with `You're offline. These are saved results.` Offline with an uncached word: the offline copy and `Open Notebook` show. |
| FIND-12 | `Add part to line` adds `part` to the end of the active line and shows the toast with `Undo`. `Undo` restores the line exactly. |
| FIND-13 | Tapping a row opens the Word sheet with focus on its heading. Escape closes it, and focus returns to that row. |
| FIND-14 | Each badge's accessible name is `Fit <n>, <label>`. Strong, Good and Stretch badges use different icons (check in the DOM or with a screenshot, not just colour). |
| FIND-15 | axe (WCAG 2.2 AA tags) finds 0 violations in the empty, results and error states. |
| FIND-16 | At 320 px wide and at 200% zoom, the search field and button reflow onto two lines with no horizontal scroll. |
