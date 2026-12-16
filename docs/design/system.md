# System UI: install hints, update banner, offline, toasts, sheets

Owner: Wren. Built by Jun (Rook reviews `sw.js`). Stories: A7, A8.
Shared rules are in [flows.md](flows.md).

## 1. Install hints (A7)

### 1.1 Detection

| Condition | Show |
| --- | --- |
| Standalone (`matchMedia('(display-mode: standalone)').matches` or `navigator.standalone`) | Nothing, anywhere |
| iOS (iPhone or iPad UA, including iPadOS reporting as Mac with touch) and not standalone | iOS hint card on Find + steps in About |
| Not iOS, and `<install>` element supported, or `navigator.install` exists, or a `beforeinstallprompt` event was captured | Android install card on Find + `Install Hookline` in About |
| None of the above | Nothing |

Check in that order: `<install>` first, then `navigator.install()`, then
`beforeinstallprompt` (doc 02). After the `appinstalled` event, hide
everything and show the toast `Hookline is installed.`

### 1.2 iOS hint card (on the Find tab)

Sits in the page flow under the navigation bar, above the search field. It
isn't a modal or an overlay, so it never covers content or focus.

```
┌──────────────────────────────────────────────┐
│ Install Hookline                             │  h2
│ Tap Share [⇪], then Add to Home Screen.      │  exact copy from A7
│ It opens like an app and works offline.      │
│                                  [ Not now ] │
└──────────────────────────────────────────────┘
```

- The required string is `Tap Share, then Add to Home Screen` (A7). The
  Share glyph is decorative (`aria-hidden="true"`), so screen readers read
  exactly that string.
- `Not now` (accessible name `Dismiss install hint`) hides it for good:
  `localStorage["hookline.iosHintDismissed"] = "1"`. It never comes back on
  Find. The steps stay available in About.
- When dismissed, focus moves to the `Word to rhyme` field.
- Never shown on Android, on desktop or in standalone mode.

### 1.3 Android install card (on the Find tab)

Same placement and dismissal (`hookline.installCardDismissed`).

```
┌──────────────────────────────────────────────┐
│ Install Hookline                             │
│ Get it on your home screen. Your songs work  │
│ offline.                                     │
│ [ Install ]                      [ Not now ] │
└──────────────────────────────────────────────┘
```

- `Install` uses the first available API (§1.1). With `<install>`, the
  element itself is the button, styled the same, with the visible text
  `Install`.
- If the user cancels the browser prompt: keep the card, with no message.
- If the API turns out to be unavailable after all: hide the card.

## 2. Update banner (A8)

Shown when a new service worker is **waiting**. Appears in the app and in
the console (the console page is in the same service-worker scope, and
the lead most needs it right after an approved change deploys).

```
├──────────────────────────────────────────────┤
│ ⟳ New version, tap to refresh        Later   │  banner, directly above the tab bar
├──────────────────────────────────────────────┤
│  Find    Count   Notebook   Roulette         │
```

- The banner is a `role="status"` region. Its main part is a button whose
  name is the exact string `New version, tap to refresh` (A8). `Later` hides
  it for this page load.
- It takes its own space in the layout (the page's bottom padding grows), so
  it never covers content or focus (2.4.11). It doesn't steal focus.
  Screen readers hear `New version available.` once.
- **Tap:** flush any pending autosave, show `Refreshing…`, post
  `{type: "SKIP_WAITING"}` to the waiting worker, and reload on
  `controllerchange`.
- If the reload hasn't happened after 5 s, show `Couldn't refresh. Close and
  reopen Hookline.`
- In the console (no tab bar), the banner sits at the bottom of the
  viewport, above the composer or action bar, with the same rules.

## 3. Offline indicator

- When the browser goes offline, a small pill appears under the navigation
  bar: `Offline. Your songs and saved rhymes still work.` It's a
  `role="status"` region, announced once.
- When back online: `Back online` for 3 s, then the pill goes away.
- It's in the layout flow (not floating), so it doesn't cover anything.
- Each screen's own offline state (see the screen specs) says what works
  there.

## 4. `offline.html` (navigation cache miss)

Shown by the service worker when a navigation fails and the page isn't
cached. It's a standalone page, styled inline or with the cached CSS.

```
┌──────────────────────────────────────────────┐
│ Hookline                                     │
│                                              │
│ You're offline                               │  h1
│ This page isn't saved on this phone yet.     │
│ Your songs, the syllable counter and rhymes  │
│ you've looked up before still work.          │
│                                              │
│ [ Open Hookline ]      [ Try again ]         │  link to "/" ; reload
└──────────────────────────────────────────────┘
```

- `Open Hookline` links to `/` (the precached shell). `Try again` reloads
  the current URL.
- `<title>`: `Offline – Hookline`. `<html lang="en">`. No external
  requests.

## 5. Toasts

- One toast region, `role="status"` and `aria-live="polite"`, directly
  above the tab bar (or the update banner, if shown). It's in the layout
  flow when visible, so it doesn't hide focus.
- One toast at a time. A new toast replaces the old one. If the old toast
  had `Undo`, its action is committed at that point.
- **Info toasts** (`Copied “part”`, `Exported 4 songs`): 4 s, then fade
  (no fade under reduced motion).
- **Undo toasts** (`Deleted “Summer nights”`, `Added “part” to line 3`,
  `Draft cleared`): **no timeout.** They stay until another toast replaces
  them, the user navigates to another screen, or taps `Dismiss`. `Undo` is a
  real button that keyboard and screen-reader users can reach. On desktop,
  Ctrl/Cmd+Z also triggers it while the toast shows.
- Toast buttons don't take focus automatically. A screen-reader user hears
  the message and the words "Undo available".

## 6. Sheets and dialogs

| | Sheet | Confirm dialog |
| --- | --- | --- |
| Element | `<dialog>` opened with `showModal()`, or `role="dialog"` + `aria-modal="true"` | `role="alertdialog"` |
| Heading | Required, linked with `aria-labelledby` | Required; body linked with `aria-describedby` |
| Initial focus | Heading (with `tabindex="-1"`) or the first field | The **safe** button (Cancel / Keep reviewing) |
| Close | `Close` button, Escape, dimmed area, swipe down, Android Back | Cancel button, Escape |
| On close | Focus returns to the trigger | Focus returns to the trigger |
| Motion | Slides up 250 ms with spring easing; a fade under reduced motion | Fade 150 ms; none under reduced motion |
| Size | Half or full height; scrolls inside; respects the top and bottom safe areas | Centered card, max 28 rem wide |

Opening a sheet pushes a history entry (`history.pushState`), so Android
Back and browser Back close it. Closing it any other way pops that entry.

## 7. Acceptance notes

| ID | Check |
| --- | --- |
| SYS-01 | iPhone 15 emulation (WebKit), not standalone: the Find tab shows a hint containing `Tap Share, then Add to Home Screen`. |
| SYS-02 | `Dismiss install hint` hides it; after a reload, it doesn't come back. |
| SYS-03 | Pixel 7 emulation: the iOS hint never shows. With a stubbed `beforeinstallprompt` event, the `Install` button shows; without any install API, no Install button exists in the DOM or it is hidden. |
| SYS-04 | Emulated `display-mode: standalone`: no install hint or Install button anywhere. |
| SYS-05 | With a waiting service worker (test hook or a second deploy), the button `New version, tap to refresh` shows. Tapping it posts `SKIP_WAITING` and the page reloads. |
| SYS-06 | Focus moved to the last element above the tab bar is not covered by the banner or a toast (check bounding boxes). |
| SYS-07 | After one online visit, `context.setOffline(true)` and a reload: the app shell and the Notebook load. A navigation to an uncached URL shows `You're offline` from `offline.html`. |
| SYS-08 | Going offline shows `Offline. Your songs and saved rhymes still work.` in a `role="status"` region. |
| SYS-09 | An Undo toast is still visible after 30 s. An info toast is gone after 5 s. |
| SYS-10 | Every sheet: Escape closes it and focus returns to its trigger. On Android emulation, `page.goBack()` closes the sheet without leaving the screen. |
| SYS-11 | axe finds 0 violations on `offline.html` and with each hint card and the banner visible. |
