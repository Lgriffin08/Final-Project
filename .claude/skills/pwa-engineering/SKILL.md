---
name: pwa-engineering
description: "Making Hookline an installable, offline-capable PWA: manifest, service worker lifecycle and updates, offline storage, iOS 26 and Android install behaviour, and when a native wrapper is needed. Use for manifest, sw.js, install or offline work."
user-invocable: false
---
# PWA engineering

Spec: `docs/02-pwa-installability.md`.

- **Manifest** (`/manifest.webmanifest`, linked from every page): `id`, `name`, `short_name`, `start_url`, `scope`, `display: "standalone"`, `background_color`, `theme_color`, icons at **192 and 512** plus a maskable 512, `description`, and narrow `screenshots`. Don't include `prefer_related_applications: true`.
- Add `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">` (180×180) and `<meta name="theme-color">`.
- **Android:** feature-detect the `<install>` element, then `navigator.install()`, then `beforeinstallprompt` (fallback). Hide the button when none exists or when already installed.
- **iOS:** there's no prompt API. When iOS Safari isn't standalone (`!matchMedia('(display-mode: standalone)').matches && !navigator.standalone`), show a dismissible "Share → Add to Home Screen" hint once. iOS 26 opens Home Screen sites as web apps by default.
- **Service worker:** precache the shell on `install`. Clean old caches on `activate`. Use the fetch strategies from the caching-strategy skill. Fall back to `/offline.html` for navigations. When a new worker is waiting, show the update banner, and `skipWaiting` on tap.
- **Storage:** songs in IndexedDB (localStorage is acceptable for the MVP), plus JSON export and import so users own their data.
- HTTPS only (Netlify). Use `localhost` in development.
- A native wrapper (Capacitor) is needed only for App Store listing, voice recording or in-app purchase. Out of scope (doc 02).
