# Playwright network mocking

Sources:
- https://playwright.dev/docs/mock
- https://playwright.dev/docs/network
(read 2026-12-16)

- Set up `page.route()` **before** `page.goto()`.
- Stub: `await page.route('**/api/words*', r => r.fulfill({ json: {...} }))`. `fulfill` takes `status`, `headers`, `body`, `json`, `contentType`.
- Patch a real response: `const res = await route.fetch(); await route.fulfill({ response: res, json: changed })`. Hookline never uses this against real APIs.
- Fail a request: `route.abort('failed')` or `route.fulfill({ status: 502, json: {...} })`.
- Block everything else: `page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort())`. This guarantees no real Datamuse, Claude or GitHub calls.
- HAR replay: `page.routeFromHAR(path, { url, update: false })`. It matches URL and method strictly.
- `context.route()` applies to all pages in a context, including popups.
- Requests made by a service worker are not seen by `page.route`. Use `context.route` or set `serviceWorkers: 'block'` in tests that stub the API.
