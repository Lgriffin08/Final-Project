# Knowledge: mobile-pwa-engineer (Jun)

- `docs/mdn-installability-and-manifest.md`: what makes a PWA installable, manifest members.
- `docs/webdev-install-ios-android.md`: how install works on iOS/iPadOS and Android, and install prompts.
- `docs/service-worker-offline.md`: lifecycle, caching strategies, updates.
- `examples/manifest.webmanifest`: a good Hookline manifest.
- `examples/check-manifest.mjs`: runnable installability checker (`node check-manifest.mjs manifest.webmanifest`).
- `examples/sw-strategies.js`: service worker with cache-first shell, network-first API and versioned cleanup; the routing function is unit-tested by `node sw-routing.test.mjs`.
