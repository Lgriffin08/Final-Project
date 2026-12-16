# Hookline flows and navigation

Owner: Wren (UX). Release 1, wave 1. Written 2026-12-16.
Readers: Sable (visual design), Jun (app screens), Ivy (console UI), Pia (tests).

This file covers the parts every screen shares: how navigation works, the
gestures, the five screen states, copy rules, accessibility rules and
platform differences. Each screen has its own spec with a text wireframe,
states, copy, focus order and acceptance notes:

| Spec | Covers | Built by |
| --- | --- | --- |
| [find.md](find.md) | Find tab (rhyme finder, theme, Fit badges), Word sheet | Jun |
| [count.md](count.md) | Count tab (syllable counter), the shared line editor, Word Swap | Jun |
| [notebook.md](notebook.md) | Notebook list, song editor, Rhymes sheet, export and import, delete with Undo | Jun |
| [roulette.md](roulette.md) | Rhyme Roulette: setup, timer, scoring, result | Jun |
| [about-and-settings.md](about-and-settings.md) | About and Settings screen, Appearance sheet, install section, Datamuse credit, console link | Jun |
| [system.md](system.md) | Install hints (iOS and Android), update banner, offline indicator, `offline.html`, toasts, sheets and dialogs | Jun (Rook reviews `sw.js`) |
| [console.md](console.md) | Every Agent Console state: checking, locked, login error, rate-limited, agent list, chat streaming, job running, proposal review, approving, committed and deploying, conflict, expired, logged out | Ivy |

Acceptance notes in each spec have IDs (for example `FIND-03`), so Pia can
cite them in tests and Jun and Ivy can cite them in hand-offs. Accessible
names written in `backticks` are exact strings, so tests can use
`getByRole(role, { name })`.

---

## 1. Navigation model

### 1.1 Structure

```
Hookline app (index.html)                       Agent Console (console.html)
┌───────────────────────────────────────────┐   ┌──────────────────────────────┐
│ Tab bar: Find | Count | Notebook | Roulette│   │ No tab bar. Separate page.   │
│                                            │   │ Locked → Agents → Chat       │
│ Find ─────────── Word sheet                │   │            └→ Review changes │
│ Count ────────── Rhymes sheet, Swap sheet  │   │                 └→ Deploying │
│ Notebook ─┬───── Import sheet              │   └──────────────────────────────┘
│           └ Song editor ── Rhymes sheet    │              ▲
│ Roulette ─────── (result is in place)      │              │ "Open Agent Console"
│                                            │              │
│ "About" button (every tab) → About and Settings ──────────┘
└───────────────────────────────────────────┘
```

- **Four tabs** in a bottom tab bar: **Find**, **Count**, **Notebook**,
  **Roulette**. Find is the default on first launch.
- **At most two levels** in the app: a tab root, plus one pushed screen
  (Song editor, or About and Settings). Everything else is a sheet.
- **Sheets** are for short tasks that return you to where you were: Word
  details, Rhymes for a line, Word Swap, Import, Appearance.
- **About and Settings** opens from an `About` button at the top right of
  every tab's navigation bar. It's a pushed screen with a Back button. It
  isn't a tab, because songwriters rarely need it.
- **The Agent Console** is a separate page (`/console`) reached from About
  and Settings → `Open Agent Console`. It has no tab bar and isn't promoted
  anywhere else. It has its own back link, `Back to Hookline`.

> Note for Kit (meta-agent): the `apple-hig-ux` skill says 3 tabs (Rhymes,
> Notebook, Roulette). The orchestrator's release 1 brief asks for 4 tabs
> (Find, Count, Notebook, Roulette). These specs follow the brief. The skill
> text should be updated.

### 1.2 Routes

Hash routes, so the static host and the service worker need no rewrites.

| Route | Screen | Level |
| --- | --- | --- |
| `/#/find` (also `/` and `/?source=pwa`) | Find tab | 1 |
| `/#/find?q=heart` | Find tab with a search run | 1 |
| `/#/count` | Count tab | 1 |
| `/#/notebook` | Notebook list | 1 |
| `/#/notebook/<songId>` | Song editor | 2 |
| `/#/roulette` | Roulette | 1 |
| `/#/about` | About and Settings | 2 |
| `/console` | Agent Console (own page, own internal states) | separate |

Sheets don't get routes. But opening a sheet pushes one history entry, so
the **Android system Back** gesture and the browser Back button close the
top sheet first, instead of leaving the screen.

### 1.3 Tab bar behaviour

- Built as `<nav aria-label="Main">` holding four links. The current tab
  has `aria-current="page"`. Don't use the ARIA `tablist` pattern; these are
  page-level destinations.
- Each tab shows an original icon **and** a text label at all times. The
  label never truncates. At large text sizes the bar grows taller, and it
  never hides labels.
- **Each tab keeps its state** when you switch away and back: search
  results and scroll position on Find, the draft on Count, the open song on
  Notebook, a running round on Roulette (its timer pauses while the tab is
  hidden, see [roulette.md](roulette.md)).
- **Tapping the current tab again** returns to that tab's root and scrolls
  it to the top (Song editor → Notebook list). Unsaved text is autosaved
  first, so nothing is lost.
- The app reopens on the **last tab used** (kept in `localStorage`). On a
  first visit it opens on Find.
- While the on-screen keyboard is open (detected from `visualViewport`), the
  tab bar hides, and the line toolbar (see [count.md](count.md)) sits just
  above the keyboard. The tab bar returns when the keyboard closes.
- The tab bar respects the bottom safe area
  (`env(safe-area-inset-bottom)`), and content scrolls under it with enough
  bottom padding that **a focused element is never hidden behind the bar,
  the update banner or a toast** (WCAG 2.4.11).

### 1.4 Navigation bar (top of every screen)

```
┌──────────────────────────────────────────────┐
│ ‹ Back          Screen title         About ⓘ │   ← level 2 shows Back
│ Large title (scrolls away into the bar)      │
└──────────────────────────────────────────────┘
```

- Level 1 screens: a large title (the tab name) and an `About` button on
  the right.
- Level 2 screens: a `Back` button on the left, labelled with the parent's
  name (`Back to Notebook`, visible text `Notebook`), and the screen title.
- Each screen has exactly one `<h1>`: the screen title. On a route change,
  focus moves to that `<h1>` (with `tabindex="-1"`), and the document title
  updates to `<Screen> – Hookline`.
- **iOS standalone mode has no reliable swipe-back gesture,** so the
  visible Back button is the main way back. Android system Back follows
  the browser history.

---

## 2. Gestures, each with a visible button

Hookline uses very few custom gestures. Every one has a button that does
the same thing, and the button is what tests and screen-reader users use.

| Gesture | Where | Does | Visible alternative |
| --- | --- | --- | --- |
| Swipe a song row left | Notebook list | Shows Delete | Row's `More actions for <title>` button → `Delete song`; also Song editor → `More` → `Delete song` |
| Swipe a sheet down | Any sheet | Closes the sheet | `Close` button in the sheet header; Escape key; Android Back |
| Tap the current tab | Tab bar | Back to the tab root, scroll to top | `Back` button; scrolling |
| Tap outside a sheet (on the dimmed area) | Any sheet | Closes the sheet | `Close` button |

**Not used, on purpose:**

- **No custom long-press inside text fields.** Long-press in a text field is
  where iOS and Android put text selection, the magnifier and the
  copy/paste menu, and screen readers use their own long-press gestures. A
  custom long-press there would break all of them. Word Swap (A10) is
  triggered by the `Swap word` button in the line toolbar instead. It acts
  on the word at the cursor. See [count.md](count.md) §5 and the open
  question at the end of this file.
- No pull-to-refresh, and no swipe between tabs (it fights horizontal
  scrolling in diffs and editors).

---

## 3. The five states every screen defines

| State | What the user sees | Rules |
| --- | --- | --- |
| **Empty** | A short prompt saying what to do, and one tappable example (a word, a song) | Never a blank screen. The example is a real button that does the thing. |
| **Loading** | Skeleton rows that match the final layout | No full-screen spinner. Set `aria-busy="true"` on the region. The live region says what is happening ("Finding rhymes for heart…"). If loading takes more than 8 s, add "Still looking…". |
| **Results** | The content | A polite live summary when results replace the old ones. Focus doesn't move. |
| **Error** | What happened, in plain words, plus a `Try again` button | Don't show error codes or upstream details in the app. Keep what the user typed. Errors are text, never only red. |
| **Offline** | What still works, and what doesn't | Never a dead end. Say what works offline (the notebook, counting, saved lookups) and offer it. |

Each screen spec lists these states, plus any extra ones (for example
"fallback results" on Find, or "time's up" on Roulette).

---

## 4. Shared components

Full specs are in [system.md](system.md). Summary:

- **Sheet:** slides up from the bottom, a `role="dialog"` with
  `aria-modal="true"` and a heading (`aria-labelledby`). It has a grabber
  and a `Close` button in the header. Focus moves into the sheet (to its
  heading or first field) and is trapped there. Escape, `Close`, the
  dimmed area or Android Back close it, and **focus returns to the button
  that opened it**. Sheets have two heights (half and full) and scroll
  inside.
- **Toast:** a short message above the tab bar, in a `role="status"`
  region. Information-only toasts ("Added to line 3") disappear after 4 s.
  **Toasts with Undo don't time out.** They stay until the user acts
  somewhere else or taps `Dismiss` (WCAG 2.2.1).
- **Confirm dialog:** `role="alertdialog"`. Used only where Undo isn't
  possible (Approve, Reject in the console). The safe button gets initial
  focus.
- **Inline message:** text under a field, linked with `aria-describedby`.
  It uses an icon plus words, and is never only red.
- **Fit badge:** the number, a label and an icon: `91 Strong`, `70 Good`,
  `42 Stretch`. The three icons differ in shape, not just colour (Sable
  designs them). Accessible name: `Fit 91, Strong`.
- **Offline indicator, update banner, install hints:** see
  [system.md](system.md).

---

## 5. Copy rules

- Talk like a songwriter: **line, verse, hook, chorus, song, rhyme,
  syllable**. Not: query, cache, API, payload, request, error code.
- Buttons are verbs: `Find rhymes`, `Add to line`, `Export songs`,
  `Approve and commit 3 files`.
- Short sentences. Say what happened, then what to do: "Couldn't reach the
  rhyme service. Check your connection and try again."
- Use sentence case everywhere, including buttons and headings.
- Quote words the user typed with curly quotes: “heart”.
- Numbers: "1 syllable", "2 syllables"; "1 rhyme", "24 rhymes". Always
  handle the singular.
- Reassure about data: "Your songs stay on this phone."
- The **Agent Console** may use technical words the lead knows (`main`,
  commit, diff, file paths), but its errors still say plainly what happened
  and whether anything changed: "Nothing was committed."

### Glossary of UI strings that recur

| Key | String |
| --- | --- |
| retry | `Try again` |
| close | `Close` |
| undo | `Undo` |
| dismiss | `Dismiss` |
| offline-pill | `Offline. Your songs and saved rhymes still work.` |
| back-online | `Back online` |
| saved | `Saved on this phone` |
| update-banner | `New version, tap to refresh` |
| ios-hint | `Tap Share, then Add to Home Screen` |

---

## 6. Accessibility baseline (applies to every spec)

WCAG 2.2 AA, as in [doc 05](../05-testing-and-accessibility.md). The
screen specs add only what's specific to each screen.

- **Screen readers:** tested with VoiceOver (iOS Safari, standalone),
  TalkBack (Android Chrome) and keyboard only (desktop). Every control has a
  name. Icon-only buttons have an `aria-label` equal to their visible
  tooltip.
- **Focus:** a visible `:focus-visible` ring from Sable's tokens, at least
  3:1 contrast. Logical order matches the visual order. Focus is never
  hidden under the tab bar, a banner, a toast or the keyboard toolbar.
- **Targets:** at least 44×44 CSS px for main controls, never under 24×24.
- **Text size:** rem units, no fixed heights on text containers. Works at
  200% zoom and at 320 px wide, with no horizontal scrolling except inside
  code diffs in the console.
- **Motion and transparency:** honour `prefers-reduced-motion` (no slide or
  spring, use a fade or nothing), `prefers-reduced-transparency` and
  `prefers-contrast: more` (solid surfaces).
- **Live regions:** one polite live region per screen for summaries, plus
  the toast region. Never announce every keystroke or every streamed token.
- **Language:** `<html lang="en">`.
- **Errors:** inline, with text, linked by `aria-describedby`, and focus
  moves to the first field with an error on submit.

---

## 7. Platform parity

| Topic | iPhone (Safari, iOS 26) | Android (Chrome) | Desktop (keyboard) |
| --- | --- | --- | --- |
| Install | Hint card: "Tap Share, then Add to Home Screen" (no prompt API) | `Install` button, shown only when `<install>`, `navigator.install()` or `beforeinstallprompt` is available | Same as Android when available; otherwise nothing |
| Back | Visible Back button (no swipe-back in standalone) | System Back closes sheets, then follows history | Back button, browser Back, Escape for sheets |
| Keyboard over content | The line toolbar sits above the keyboard (`visualViewport`) | Viewport resizes; same toolbar | No virtual keyboard; toolbar sits above the tab bar |
| Export file | The download opens the share sheet or Files. Fallback: Web Share with a file (Jun to verify on a device) | Downloads to Downloads | Downloads |
| Haptics | None (no web API on iOS) | Optional `navigator.vibrate(10)` on Add, off under reduced motion | None |

Every flow in these specs is the same on both phones. Only install and
system Back differ.

---

## 8. Open questions

| # | Question | For |
| --- | --- | --- |
| Q1 | Backlog A10 says "Given I long-press a word". These specs use a `Swap word` button instead, because long-press in a text field conflicts with native selection and screen readers. A10 is a stretch story. Accept the button trigger? | Orchestrator, then the lead |
| Q2 | Roulette: when line 2's last word isn't in the seed's `rel_rhy`, `rel_nry` or `sl` results, Fit has no `rhymeQuality`. These specs show "Not a rhyme we know" and no number. Confirm, or define a score. | Lex |
| Q3 | The console's Job running state has a `Cancel` button (doc 04 §7), but there's no cancel endpoint in the backlog. Add `POST /api/jobs/:id/cancel` (the job checks a flag between rounds), or rename it to `Stop watching`. See [console.md](console.md) §8. | Ada, Ivy |
| Q4 | Daily chat cap reset time (midnight UTC?) for the "limit reached" copy. | Ada |
| Q5 | The iOS hint: backlog says "iOS Safari". Since iOS 16.4, Chrome, Edge and Firefox on iOS can also install from Share. These specs show the hint in any iOS browser that isn't standalone. Confirm. | Orchestrator |
