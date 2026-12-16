# Running Playwright in this repo's cloud container

Source: this session's environment notes and docs/deploy.md (2026-12-16)

- Chromium is preinstalled at `/opt/pw-browsers`; `require('playwright')` works. **Never run `playwright install`.**
- WebKit is not installed here, so the iPhone 15 project is skipped locally. Report it as "not run", never "passed".
- Pass `--trace off` (the `test:e2e` script does) unless debugging one failure.
- The e2e web server is `scripts/static-server.mjs` (port 4173). It returns 501 for every `/api/*`, so every spec must stub the API.
- Serve test pages with `charset=utf-8` (header or `<meta charset>`). Without it, non-ASCII text such as "·" or "’" is garbled and `getByText` silently never matches.
