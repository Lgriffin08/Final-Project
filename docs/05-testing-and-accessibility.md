# 05 — Testing and accessibility

Sources (read 2026-12-16): Playwright [Accessibility testing](https://playwright.dev/docs/accessibility-testing)
(`@axe-core/playwright`), [Playwright](https://playwright.dev/) (Chromium,
Firefox and WebKit runners), MDN PWA guides (doc 02), Netlify deploy docs
(doc 03), [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Test pyramid

| Layer | Tool | What it covers | Runs |
| --- | --- | --- | --- |
| Unit | **Vitest** (or `node --test`) | `fit.js` scoring (the doc 01 fixtures: "part" ≈ 91, "impart" ≈ 70), syllable-count aggregation, `allowlist.ts` (every DENY regex, plus traversal like `public/../netlify/x`, `%2e%2e`, backslashes), session cookie sign/verify/expiry, Datamuse query allow-list, `build-agents.mjs` parsing and model mapping | Every build (`npm test` is part of the Netlify build command, so a failing test blocks the deploy) |
| Function / integration | Vitest with mocked `fetch` | `words` proxy (caps `max`, rejects unknown params, sets cache headers), `auth-login` (rate-limit and lockout paths), `proposal-approve` (409 when `main` moved, refuses denied paths even if the stored proposal contains them, sends one commit) | Every build |
| End-to-end | **Playwright** against `netlify dev` locally and against the **Deploy Preview URL** in CI | Rhyme search → results with Fit badges; save a song → reload → still there; offline: precache, then `context.setOffline(true)`, the app shell and notebook still load; console: wrong password rejected, right password → list → chat (Claude mocked with a route stub) → proposal → approve (GitHub mocked) | On PRs |
| Mobile emulation | Playwright projects `devices['iPhone 15']` (WebKit) and `devices['Pixel 7']` (Chromium) | Layout at 390 px, tap targets, the iOS "Add to Home Screen" hint shows only on iOS-not-standalone | On PRs |
| Manual, real devices | An iPhone (Safari, iOS 26) and an Android phone (Chrome) | Install from the Share menu / install prompt, icon and splash correct, standalone launch, offline launch, update banner after a redeploy | Before each release |

Never call the real Claude, GitHub or Datamuse APIs in automated tests.
Stub them with `page.route()` or `fetch` mocks. Use one optional
`SMOKE=1` script that hits the real deploy, for manual runs.

PWA checks: Chrome DevTools → Application panel (manifest has no errors,
service worker activated, "installable"). Add a unit test that loads
`manifest.webmanifest` and asserts the Chromium-required members from doc 02:
name/short_name, 192 and 512 icons, start_url, display, id, and no
`prefer_related_applications: true`.

Security regression tests (must exist before the console ships):
`GET /api/agents` without a cookie → 401. Tampered cookie → 401. Approve
without the `Origin` header → 403. A proposal with `netlify/functions/x.mts`
→ rejected at proposal time *and* at approve time. A build-output scan finds
no `sk-ant-`, `github_pat_` or `ghp_` strings in `public/`.

## Accessibility target: WCAG 2.2 level AA

Automated: in each e2e page test, run
`const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze(); expect(results.violations).toEqual([]);`.
Playwright's docs stress that automated scans catch only some issues, so
combine them with manual checks.

Hookline-specific requirements:

- **Fit score is never colour-only.** Show the number plus a label
  ("Strong / Good / Stretch") (WCAG 1.4.1). Text contrast ≥ 4.5:1, UI
  component contrast ≥ 3:1 (1.4.3 / 1.4.11), checked for the dark theme.
- **Live results:** the rhyme list container gets `aria-live="polite"` and a
  short summary ("24 rhymes for heart, best: part"), so screen-reader users
  hear results without focus moving. The streaming chat text in the console
  uses a polite live region that announces when a message finishes, not
  every token.
- **Labels:** every input has a visible `<label>` (search word, theme, lyric
  lines). Icon-only buttons (save, copy rhyme, approve) have accessible
  names.
- **Keyboard:** everything is reachable and operable by keyboard. Visible
  focus indicator (2.4.7, and 2.4.11 *Focus Not Obscured*: the bottom nav
  must not cover focused items). Escape closes dialogs. Focus returns to the
  trigger.
- **Touch targets ≥ 24×24 CSS px** (2.5.8). Aim for 44×44 for the main
  buttons on mobile.
- **No timing traps:** Rhyme Roulette's 60 s timer can be paused, extended
  or switched off (2.2.1).
- **Reduced motion:** honour `prefers-reduced-motion`.
- **Language and zoom:** `<html lang="en">`. Layout works at 200% zoom and
  320 px width (1.4.10 Reflow). Never set `user-scalable=no`.
- **Approve is deliberate:** the Approve button has a clear name ("Approve
  and commit 3 files") and needs a confirm step. That's good for
  accessibility (3.3.4 Error Prevention) and for safety.
- Manual pass before release: VoiceOver on iOS, TalkBack on Android,
  keyboard only on desktop.

## Definition of done (per feature)

1. Unit tests and e2e tests pass in CI. axe finds 0 violations on touched
   pages.
2. Works offline where doc 02 says it should.
3. Deploy Preview checked on one real phone.
4. No new secret-scan hits. Allow-list tests unchanged or extended, never
   loosened without the Security agent's sign-off.
