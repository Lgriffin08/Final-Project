# About and Settings

Owner: Wren. Built by Jun. Stories: A9, A7 (install section), A5 (data
section). Shared rules are in [flows.md](flows.md).

Reached from the `About` button in every tab's navigation bar. Level 2
screen, route `#/about`. Back returns to the tab it was opened from.

## 1. Wireframe

```
┌──────────────────────────────────────────────┐
│ ‹ Back                 About                 │  Back label = previous tab ("Find")
├──────────────────────────────────────────────┤
│ Hookline                                     │
│ Find rhymes that fit your line, count        │
│ syllables, and keep your lyrics offline.     │
│                                              │
│ INSTALL                                      │  h2 (section shown only when not installed)
│  [ Install Hookline ]          (Android)     │
│  Tap Share, then Add to Home Screen. (iOS)   │
│                                              │
│ YOUR SONGS                                   │  h2
│  Your songs stay on this phone. Hookline has │
│  no accounts and doesn't upload your lyrics. │
│  [ Export songs ]  [ Import songs ]          │
│                                              │
│ SETTINGS                                     │  h2
│  Appearance                     System  ›    │  opens Appearance sheet
│  Announce syllable counts                    │
│  while typing                    [ ○── ]     │  switch, off by default
│                                              │
│ CREDITS                                      │  h2
│  Rhymes and word data from the Datamuse API. │  link
│  Datamuse keeps a daily log of word lookups  │
│  and deletes it at the end of each day.      │
│                                              │
│ FOR THE PROJECT LEAD                         │  h2, subdued
│  Open Agent Console ›                        │  link to /console
│                                              │
│ Version 1.0.0 (build abc1234)                │  caption
└──────────────────────────────────────────────┘
```

## 2. Behaviour and copy

- **Install section** (see [system.md](system.md) §1 for the detection
  rules):
  - Android or desktop with an install API: the button `Install Hookline`.
    It's hidden when no API is available.
  - iOS not standalone: the steps `Tap Share, then Add to Home Screen.`,
    with an original Share glyph before "Share" (`aria-hidden`, because the
    word carries the meaning). This shows even if the Find-tab hint was
    dismissed.
  - Already installed (standalone), or nothing available: the whole section
    is hidden.
- **Your songs:** the same `Export songs` and `Import songs` actions as the
  Notebook ([notebook.md](notebook.md) §4).
- **Appearance:** opens a half sheet titled `Appearance` with a radio group:
  `Match system` (default), `Dark`, `Light`. The choice applies at once and
  is saved in `localStorage`. (Sable decides whether Light ships in release
  1. If not, remove the row.)
- **Announce syllable counts while typing:** a switch (`role="switch"`,
  `aria-checked`). When on, the line editor announces the active line's
  count 1 s after typing stops ([count.md](count.md) §2).
- **Credits (A9):** the link text is `Datamuse API` and it goes to
  `https://www.datamuse.com/api/` (opens in a new tab with
  `rel="noopener noreferrer"`). The privacy line comes from doc 01.
- **Agent Console link:** a plain link, `Open Agent Console`, to
  `/console`. It's subdued but must still pass contrast (4.5:1).
- **Version:** from a constant Jun's build sets. It helps the lead check
  that an approved change has deployed.

## 3. States

| State | What shows |
| --- | --- |
| **Results** | As in the wireframe. |
| **Empty** | Not applicable (the screen is static). |
| **Loading** | None; the screen is static. |
| **Error** | Only from Export or Import (see [notebook.md](notebook.md)). |
| **Offline** | Everything works except the Datamuse link and the console link. Under the console link: `The console needs a connection.` (shown only offline). |

## 4. Focus order

`<h1>` About → `Back` → Install button (if shown) → `Export songs` →
`Import songs` → `Appearance` → announce switch → `Datamuse API` link →
`Open Agent Console` → tab bar.

## 5. Acceptance notes

| ID | Check |
| --- | --- |
| ABOUT-01 | About contains a link named `Datamuse API` pointing to `https://www.datamuse.com/api/`. |
| ABOUT-02 | About contains the text `Your songs stay on this phone.` |
| ABOUT-03 | `Open Agent Console` links to `/console`. |
| ABOUT-04 | In standalone mode (emulated `display-mode: standalone`), the Install section is hidden. |
| ABOUT-05 | iPhone 15 emulation, not standalone: the Install section shows `Tap Share, then Add to Home Screen.` and no `Install Hookline` button. |
| ABOUT-06 | The announce switch has `role="switch"` and toggles `aria-checked`; the setting survives a reload. |
| ABOUT-07 | Back returns to the tab About was opened from, and focus lands on that tab's `<h1>`. |
| ABOUT-08 | axe finds 0 violations on About and on the Appearance sheet. |
