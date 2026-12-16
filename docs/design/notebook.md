# Notebook: song list, song editor, export and import

Owner: Wren. Built by Jun. Story: A5 (plus A4 in the editor).
Shared rules are in [flows.md](flows.md). The line editor is specified in
[count.md](count.md).

**Job to be done:** "Keep my songs safe on my phone, even on the train, and
let me take them with me."

## 1. Notebook list (level 1)

```
┌──────────────────────────────────────────────┐
│ Notebook                     [+ New song] ⓘ  │  h1, primary action, About
├──────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────┐ │
│ │ Summer nights                        ⋯   │ │  row = link to editor; ⋯ = More actions
│ │ I left my heart out on the train         │ │  first line preview
│ │ Edited today, 9:41                       │ │
│ ├──────────────────────────────────────────┤ │
│ │ Untitled song                        ⋯   │ │
│ │ No lines yet                             │ │
│ │ Edited 12 Dec                            │ │
│ └──────────────────────────────────────────┘ │
│                                              │
│ Your songs stay on this phone.               │  footnote
│ [ Export songs ]  [ Import songs ]           │  secondary buttons
├──────────────────────────────────────────────┤
│  Find    Count   Notebook   Roulette         │
└──────────────────────────────────────────────┘
```

- Sorted by last edited, newest first.
- **Row:** a link to `#/notebook/<id>`, with the accessible name
  `Summer nights, edited today 9:41`. The `⋯` button has the accessible name
  `More actions for Summer nights` and opens a menu with `Rename`,
  `Duplicate` and `Delete song`.
- **Swipe left** on a row shows a `Delete` button. The `⋯` menu is the
  visible alternative ([flows.md](flows.md) §2).
- `New song` creates an empty song titled `Untitled song`, opens the
  editor and focuses the title field.

## 2. Song editor (level 2)

```
┌──────────────────────────────────────────────┐
│ ‹ Notebook                    Done    ⋯ More │  Back, Done, More menu
├──────────────────────────────────────────────┤
│ Song title                                   │  visible label
│ ┌──────────────────────────────────────────┐ │
│ │ Summer nights                            │ │
│ └──────────────────────────────────────────┘ │
│ Saved on this phone                          │  save status (role=status)
│                                              │
│ (line editor, as in count.md)                │
├──────────────────────────────────────────────┤
│ [ Rhymes for “rain” ] [ Swap word ] [ + Line]│  line toolbar
└──────────────────────────────────────────────┘
```

- **Autosave:** 500 ms after any change, to IndexedDB (`localStorage` is
  acceptable for the MVP). The status text changes from `Saving…` to
  `Saved on this phone`. Only the change to `Saved on this phone` after a
  pause is announced, and at most once every 10 s, so it isn't chatty.
- `Done` flushes the save and returns to the list. Back does the same.
  There's no separate Save button, so a song can't be lost by forgetting to
  tap one.
- **More menu:** `Export this song`, `Duplicate`, `Delete song`.
- `<h1>` is the song title (visually the title field acts as the heading;
  give the page a visually hidden `<h1>` with the song title, and keep the
  field labelled `Song title`).

## 3. Delete with Undo

- `Delete song` (from the list or the editor) deletes immediately, with no
  confirm dialog. From the editor, it returns to the list.
- The toast `Deleted “Summer nights”` has `Undo`. Like every Undo toast, it
  **doesn't time out** ([flows.md](flows.md) §4). It goes away when the
  user acts somewhere else or taps `Dismiss`.
- `Undo` restores the song with the same ID, content and position. Focus
  moves to the restored row.
- After a delete, focus moves to the next row, or the previous row if it was
  the last, or the `New song` button if the list is now empty.

## 4. Export and import

### Export

- `Export songs` downloads `hookline-songs-YYYY-MM-DD.json`, holding every
  song: `{ app: "hookline", version: 1, exportedAt, songs: [{ id, title,
  lines, createdAt, updatedAt }] }`. Jun owns the exact schema.
- Toast: `Exported 4 songs`.
- With no songs: the button still shows, and tapping it gives the toast
  `No songs to export yet.` (Disabled buttons are hard to discover with a
  screen reader.)
- iOS: if a blob download doesn't work in standalone mode, fall back to
  `navigator.share({ files })`. Jun must check this on a real iPhone.

### Import

`Import songs` opens the file picker (`accept=".json,application/json"`).
After a file is picked, the Import sheet opens:

```
┌──────────────────────────────────────────────┐
│               ───                     Close  │
│ Import songs                                 │  h2
│ hookline-songs-2026-12-01.json               │
│                                              │
│ 3 songs in this file                         │
│  • 2 new songs will be added                 │
│  • 1 song is already in your notebook        │
│    and will be skipped                       │
│  • 1 song has the same name as one of yours  │
│    but different lines. Both will be kept.   │
│                                              │
│ Nothing in your notebook will be changed     │
│ or replaced.                                 │
│                                              │
│ [ Cancel ]            [ Import 3 songs ]     │
└──────────────────────────────────────────────┘
```

- Matching rules (A5: "added without overwriting different songs"):
  - Same ID and same content → skipped.
  - Same ID but different content → added as a new song with a new ID and
    the title suffix ` (imported)`.
  - New ID → added.
- The button counts the songs that will be added: `Import 2 songs`. If none
  will be added: the text `All 3 songs are already in your notebook.` and
  only a `Close` button.
- After import: the toast `Imported 2 songs`, and the list shows them.
- **Invalid file** (not JSON, wrong `app`, unknown `version`, bad song
  shape, or over 5 MB): the sheet shows `This file isn't a Hookline export.
  Nothing was changed.` with `Choose another file` and `Close`. Nothing is
  written.

## 5. Rhymes sheet (from the line toolbar)

Lets you find a rhyme without leaving the song. Full-height sheet. It reuses
the Find results list ([find.md](find.md)) without the theme controls,
though the session theme still applies.

```
┌──────────────────────────────────────────────┐
│               ───                     Close  │
│ Rhymes for “rain”                            │  h2
│ ┌──────────────────────────────┐ [ Find ]    │  prefilled, editable
│ │ rain                         │             │
│ └──────────────────────────────┘             │
│ 31 rhymes for “rain”                         │
│ PERFECT RHYMES                               │
│ │ train       1 syllable   ★ 93 Strong  [+]│ │
│ │ again       2 syllables  ★ 82 Strong  [+]│ │
```

- It searches as soon as it opens, for the active line's last word.
- `Add` puts the word at the end of the active line, and the sheet **stays
  open** so the writer can compare. The toast says `Added “train” to
  line 4` with `Undo`.
- Tapping a row opens the word details inline (the same content as the
  Word sheet in [find.md](find.md) §5, shown as an expanded row, not a
  second sheet).
- It has all the Find states (loading, error, offline, fallback).

## 6. States

| Screen | State | What shows |
| --- | --- | --- |
| List | **Empty** | `No songs yet.` / `Start one here, or save a draft from Count. Your songs stay on this phone.` Buttons: `New song` (primary), `Import songs` |
| List | **Loading** | 3 skeleton rows while IndexedDB opens (normally under 100 ms; skip the skeleton if it's faster than 150 ms) |
| List | **Results** | Rows as in §1 |
| List | **Error** | Storage can't be opened (for example, private browsing that blocks IndexedDB): `Couldn't open your notebook on this phone.` / `Private browsing can block saving. Try a normal window.` + `Try again` |
| List | **Offline** | Works fully. The global offline pill only. |
| Editor | **Empty** | Title field focused. One empty line with the placeholder `First line of your song`. |
| Editor | **Saving / Saved** | Status text as in §2. |
| Editor | **Save error** | `Couldn't save. Your phone's storage may be full.` with `Export songs` (so the writer can keep a copy) and `Try again`. Text stays in the fields. |
| Editor | **Not found** | `#/notebook/<id>` for a missing ID: `This song isn't in your notebook.` + `Back to Notebook` |
| Editor | **Offline** | Works fully. The Rhymes sheet follows the Find offline states. |

## 7. Focus order

**List:** `<h1>` Notebook → `New song` → `About` → each row (link, then `⋯`)
→ `Export songs` → `Import songs` → tab bar.

**Editor:** `<h1>` (visually hidden, song title) → `Back to Notebook` →
`Done` → `More` → `Song title` → save status (not focusable, it's a status
region) → lines → line toolbar → tab bar.

**Import sheet:** heading → summary → `Cancel` → `Import N songs`. On
close, focus returns to `Import songs`.

## 8. Acceptance notes

| ID | Check |
| --- | --- |
| NOTE-01 | Create a song with a title and two lines, reload: it's in the list with the same title and lines. Repeat after going offline: still there. |
| NOTE-02 | Typing in the editor shows `Saved on this phone` within 1 s of stopping, without pressing any button. |
| NOTE-03 | `Delete song` removes the song and shows a toast with `Undo` that's still there after 30 s. `Undo` restores it with the same title, lines and position. |
| NOTE-04 | Every row has a `More actions for <title>` button whose menu includes `Delete song` (the button alternative to swipe). |
| NOTE-05 | `Export songs` downloads a `.json` file whose `songs` array has every song. |
| NOTE-06 | Importing a valid file that holds one existing song (same content) and one new one adds only the new song. A file with a same-ID, different-content song adds it with ` (imported)` and leaves the original unchanged. |
| NOTE-07 | Importing an invalid file shows `This file isn't a Hookline export. Nothing was changed.`, and the song count is unchanged. |
| NOTE-08 | `Rhymes for “<word>”` in the toolbar opens the Rhymes sheet already searching for the last word of the active line. `Add` puts the word at the end of that line and the sheet stays open. |
| NOTE-09 | Escape closes the Rhymes and Import sheets, and focus returns to the button that opened them. |
| NOTE-10 | Opening `#/notebook/does-not-exist` shows the not-found copy and a way back. |
| NOTE-11 | Empty list shows `No songs yet.` with `New song` and `Import songs`. |
| NOTE-12 | axe finds 0 violations on the empty list, the filled list, the editor and the Import sheet. |
