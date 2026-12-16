# Count tab and the line editor

Owner: Wren. Built by Jun on Lex's `syllables.js`.
Stories: A4, A10 (stretch). Shared rules are in [flows.md](flows.md).

**Job to be done:** "Does this line scan? Does verse two match verse one?"

The **line editor** described here is one component, used in three places:
the Count tab (a scratch draft), the Song editor ([notebook.md](notebook.md))
and the two Roulette lines ([roulette.md](roulette.md)).

## 1. Wireframe (Count tab, with text)

```
┌──────────────────────────────────────────────┐
│ Count                                About ⓘ │  h1
│ [ Save as song ]                [ Clear ]    │  toolbar
├──────────────────────────────────────────────┤
│ Line 1                                       │  visually hidden label
│ ┌────────────────────────────────────┐  8    │  count, right-aligned
│ │ I left my heart out on the train   │       │
│ └────────────────────────────────────┘       │
│ ┌────────────────────────────────────┐  ~9   │  "~" = estimated
│ │ and every stop just let it rain    │       │
│ └────────────────────────────────────┘       │
│ ┌────────────────────────────────────┐       │  blank line = verse break, no count
│ └────────────────────────────────────┘       │
│ ┌────────────────────────────────────┐       │
│ │                                    │       │  placeholder on the last empty line
│ └────────────────────────────────────┘       │
├──────────────────────────────────────────────┤
│ [ Rhymes for “rain” ] [ Swap word ] [ + Line]│  line toolbar (acts on the active line)
├──────────────────────────────────────────────┤
│  Find    Count   Notebook   Roulette         │  tab bar (hidden while keyboard is open)
└──────────────────────────────────────────────┘
```

## 2. Line editor behaviour

- **One field per line.** Each line is its own auto-growing `<textarea
  rows="1">`, so the count can sit beside its line even when a long line
  wraps. Labels are visually hidden: `Line 1`, `Line 2`, …
- **Keys:**
  - Enter splits the line at the cursor and moves focus to the new line.
  - Backspace at the start of a line joins it to the line above. On an empty
    line, it removes the line and moves focus to the end of the line above.
  - Arrow Up at the start of a line, or Arrow Down at the end, moves to the
    neighbouring line.
  - Tab and Shift+Tab move through the page as usual. They don't insert
    tabs.
- **Paste** of multi-line text splits into separate lines.
- **The count** sits to the right of each line. It is the sum of the word
  counts. Punctuation is ignored, and each part of a hyphenated word counts
  separately (A4).
  - It updates **300 ms after typing stops** (debounced).
  - Words already looked up use the cached count, with no new request.
  - Words not yet known get Lex's local estimate straight away. The line
    shows `~9` until every word has a looked-up count, then `9`.
  - Offline, unknown words keep the estimate, so the line keeps `~`.
  - Blank lines show no count. They mark a verse break.
- **Estimated counts are marked with more than colour:** the `~` prefix
  plus the accessible text `about 9 syllables, estimated`.
- **Screen readers:** each line's count is linked with
  `aria-describedby`, so it's read when the line gets focus ("Line 2, and
  every stop just let it rain, edit text, about 9 syllables, estimated").
  Counts are **not** announced while typing by default. Settings has
  `Announce syllable counts while typing` (off by default). When it's on,
  the count is announced politely 1 s after typing stops
  ([about-and-settings.md](about-and-settings.md)).
- **Active line:** the most recently focused line. The line toolbar and the
  Find tab's `Add` button act on it. It has a subtle visual marker (Sable)
  that isn't colour alone, for example a leading bar.

### Line toolbar

Sits at the bottom, within thumb reach. When the keyboard is open, it rides
just above it (`visualViewport`). It's a `role="toolbar"` with the label
`Line tools`, and arrow keys move between its buttons.

| Button | Does | Notes |
| --- | --- | --- |
| `Rhymes for “rain”` | Opens the Rhymes sheet for the active line's last word ([notebook.md](notebook.md) §5). | The label tracks the last word. With no word: `Find rhymes`, which opens the sheet with an empty search field. |
| `Swap word` | Opens the Word Swap sheet for the word at the cursor (§5). | Stretch (A10). Hidden if A10 isn't built. |
| `New line` (icon +) | Adds a line after the active one and focuses it. | Same as Enter, for people not using a keyboard. |

Pressing a toolbar button doesn't lose the active line. When the sheet
closes, focus returns to the button, and `Undo` in the toast restores
changes.

## 3. Count tab specifics

- The draft autosaves to `localStorage` (`hookline.countDraft`) 500 ms
  after a change, and comes back on reload, including offline.
- `Save as song` creates a song in the Notebook from the draft. It asks for
  a title in a small sheet (`Song title`, prefilled with the first line, up
  to 40 characters), then shows the toast `Saved to Notebook` with the
  button `Open`. The draft is then cleared.
- `Clear` empties the draft at once, with the toast `Draft cleared` and
  `Undo` (no confirm dialog).

## 4. States

| State | What shows |
| --- | --- |
| **Empty** | One empty line with the placeholder `Type a line, like: I left my heart out on the train`. Under it: `Each line shows its syllable count.` `Save as song` and `Clear` are hidden until there's text. |
| **Loading** | No spinner. Unknown words show the estimate (`~`) until their lookups return. |
| **Results** | Counts beside lines. |
| **Error** | A lookup fails: keep the estimate (`~`). No error message per word. If every lookup in the last 30 s failed while online, show one quiet note under the toolbar: `Some counts are estimates right now.` |
| **Offline** | Counting works with estimates. The global offline pill shows ([system.md](system.md)). Lines with unknown words show `~`. |
| **Storage full** | Autosave fails: an inline note at the top: `Couldn't save your draft. Your phone's storage may be full.` with the button `Copy draft`. |

## 5. Word Swap sheet (stretch, A10)

Trigger: `Swap word` in the line toolbar. It acts on the word at the cursor,
or the selected word. If the cursor is in a gap, it takes the word before
it. (No long-press. See [flows.md](flows.md) §2 and Q1.)

```
┌──────────────────────────────────────────────┐
│               ───                     Close  │
│ Swap “broken”                                │  h2
│ Words with 2 syllables that mean something   │
│ close.                                       │
│  [ shattered ]  [ fractured ]  [ wounded ]   │  buttons
│  [ busted ]  [ cracked open ]                │
└──────────────────────────────────────────────┘
```

- Calls `ml=<word>&md=s&max=30` through `/api/words` and keeps only words
  with the same syllable count (filtered client-side).
- Tapping a word replaces it in the line, closes the sheet and shows the
  toast `Swapped “broken” for “shattered”` with `Undo`. Focus returns to the
  line at the end of the swapped word.
- States: loading (5 skeleton chips), empty (`No 2-syllable swaps for
  “broken”.` + `Show all syllable counts`, which drops the filter), error
  (`Couldn't load swaps.` + `Try again`), offline (`Swaps need a
  connection, unless you've looked this word up before.`).

## 6. Focus order (Count tab)

1. `<h1>` Count
2. `About`
3. `Save as song`, `Clear` (when shown)
4. Line 1, Line 2, … (the count text isn't focusable; it's in the
   description)
5. Line toolbar: `Rhymes for …`, `Swap word`, `New line`
6. Tab bar

## 7. Acceptance notes

| ID | Check |
| --- | --- |
| COUNT-01 | Type `I left my heart out on the train` in line 1: a count shows beside it within 1 s of the last keystroke, and changes when a word is added. |
| COUNT-02 | `heart, out!` and `heart out` give the same count (punctuation ignored). `well-known` counts as `well` + `known`. |
| COUNT-03 | Type a word, delete it and type it again: no second `/api/words` request for that word. |
| COUNT-04 | Offline with an unknown word: the line shows `~N`, and its accessible description contains `estimated`. |
| COUNT-05 | Enter splits a line; Backspace at the start of a line joins it to the one above; pasting three lines creates three lines. |
| COUNT-06 | Reload (also offline): the draft is still there. |
| COUNT-07 | `Clear` empties the draft and shows `Undo`; `Undo` brings back every line. |
| COUNT-08 | `Save as song` creates a song that appears in the Notebook with the given title and lines. |
| COUNT-09 | Each line has an accessible name `Line N`, and its count is in `aria-describedby`. No live announcement while typing unless the setting is on. |
| COUNT-10 | With the on-screen keyboard open (mobile emulation), the line toolbar is visible and the focused line is not hidden behind it. |
| COUNT-11 | (A10, if built) `Swap word` on `broken` lists only 2-syllable words. Picking one replaces it and offers `Undo`. |
| COUNT-12 | axe finds 0 violations on the empty and filled Count tab. |
