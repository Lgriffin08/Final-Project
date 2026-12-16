# Knowledge: qa-engineer (Pia)

- `docs/playwright-emulation.md`: device projects, offline, colour scheme, reduced motion.
- `docs/playwright-mocking.md`: `page.route` stubs so tests never call real APIs.
- `docs/playwright-accessibility.md`: axe scans with WCAG 2.2 AA tags.
- `docs/environment-notes.md`: how browsers run in this repo's cloud container.
- `examples/route-stub.spec.mjs`: runnable Playwright (library mode) test: a tiny page, a stubbed `/api/words`, Pixel 7 emulation, offline check. Run `node route-stub.spec.mjs`.
- `examples/unit-example.test.mjs`: runnable `node:test` unit test with a mocked `fetch` (`node --test unit-example.test.mjs`). Hookline's suite uses Vitest with the same shape.
