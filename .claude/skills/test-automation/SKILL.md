---
name: test-automation
description: "Hookline's automated testing: Vitest unit and function tests with mocked fetch, Playwright end-to-end tests on WebKit and Chromium phone profiles, axe scans. Use when writing tests or making code testable."
user-invocable: false
---
# Test automation

- **Unit (Vitest):** `tests/unit/**/*.test.js`. Pure logic: fit score (fixtures from the fit-score-scoring skill), syllable totals, the path allow-list (every deny rule plus traversal tricks), cookie sign and verify, Datamuse parameter filter, agent-file parsing.
- **Functions (Vitest):** `tests/functions/**/*.test.ts`. Import the handler and call it with `new Request(url, init)` and a stub context. Mock `globalThis.fetch` and `@netlify/blobs`. Cover 401, 403, 409, 429, 413 and Datamuse returning `[]`.
- **End-to-end (Playwright):** `tests/e2e/**/*.spec.js`. Projects `Pixel 7` (Chromium) and `iPhone 15` (WebKit). Serve `public/` statically and stub every `/api/*` route with `page.route()`. Flows: rhyme search → badges, a song survives a reload, offline (`context.setOffline(true)`), the iOS install hint, and the console (login → chat → proposal → approve).
- **Accessibility:** run axe in each page test (see accessibility-wcag22).
- **Never** call real Claude, GitHub or Datamuse in automated tests.
- **Never** skip, delete or weaken a test to get green. Fix the code or report it.
- Run Playwright with `--trace off`. Use `--trace on` only to debug one failing test. Browsers are preinstalled; don't run `playwright install`.
- Commands: `npm test` (unit and functions; part of the Netlify build), `npm run test:e2e`.
