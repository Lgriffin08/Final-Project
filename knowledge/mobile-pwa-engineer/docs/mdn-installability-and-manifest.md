# MDN: installability and the web app manifest

Sources:
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Tutorials/js13kGames/Offline_Service_workers
(read 2026-12-16)

- Link the manifest from **every** page: `<link rel="manifest" href="/manifest.webmanifest">`.
- Served over HTTPS (localhost is exempt).
- Chromium installability needs:
  - `name` or `short_name`
  - icons at 192 px and 512 px
  - `start_url`
  - `display` (or `display_override`) of `fullscreen`, `standalone`, `minimal-ui` or `window-controls-overlay`
  - `prefer_related_applications` false or absent
- A service worker is **not** required for installability in current Chromium, but Hookline needs one for offline.
- `id` is recommended (a stable app identity even if `start_url` changes).
- Useful members: `scope`, `theme_color`, `background_color`, `description`, `screenshots` (`form_factor: "narrow"` for phones), `shortcuts`, `orientation`, icons with `purpose: "maskable"` (keep content in the 80% safe zone).
- Programmatic install: `beforeinstallprompt` (Chromium only). Call `preventDefault()`, keep the event, call `prompt()` from a user gesture, then read `userChoice`. Newer browsers also have an `<install>` element and `navigator.install()`. Feature-detect and fall back.
- `display-mode: standalone` media query and `navigator.standalone` (iOS) tell you the app is running installed. Hide the install hint then.
