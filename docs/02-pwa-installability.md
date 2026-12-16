# 02 — Making Hookline installable (iPhone and Android), and when to go native

Sources: MDN [Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
(last modified 2026-12-10), MDN [Web application manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest),
MDN [Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation),
WebKit [Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/),
[Capacitor docs](https://capacitorjs.com/docs/). All read on 2026-12-16.

## Minimum requirements (what MDN lists)

1. **A web app manifest** linked from **every page**:
   `<link rel="manifest" href="/manifest.webmanifest">`. Serve it as
   `application/manifest+json` (`.json` with `application/json` also works).
2. **Required members for Chromium browsers** (Chrome, Samsung Internet,
   Edge):
   - `name` or `short_name`
   - `icons` with a **192 px and a 512 px** icon
   - `start_url`
   - `display` and/or `display_override`
   - `prefer_related_applications` set to `false` or absent
3. **Recommended:** an `id` member. MDN says "Always include an `id`."
4. **HTTPS** (or `localhost`/`127.0.0.1` in development). Netlify serves
   HTTPS by default.
5. **A service worker** is *not* required for installability (per MDN).
   Hookline still ships one for offline use: a songwriter on a train must be
   able to open their notebook.

### Hookline manifest (starting point)

```json
{
  "id": "/",
  "name": "Hookline — Rhymes & Lyrics",
  "short_name": "Hookline",
  "description": "Find rhymes that fit your line, count syllables, and keep your lyrics offline.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#14121f",
  "theme_color": "#14121f",
  "categories": ["music", "entertainment", "productivity"],
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screens/rhymes.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow", "label": "Rhyme finder with Fit scores" }
  ]
}
```

`description` and `screenshots` show in the install prompt **on Android
only** (MDN). `name`, `background_color` and `icons` generate the splash
screen.

## Android

- Only **Chrome on devices with Google Mobile Services** and **Samsung
  Internet on Samsung devices** install a real **WebAPK**: an app-launcher
  entry, an entry in the app switcher, and an entry in system settings.
  Firefox, Edge and Opera add a browser-badged home-screen shortcut instead
  (MDN).
- Custom install button: MDN now recommends the declarative `<install>`
  element or `navigator.install()`, with **`beforeinstallprompt` only as a
  fallback** for browsers without them. Feature-detect all three and hide
  the button when none is available.

## iPhone / iPad

- **iOS 16.4+:** install from the **Share menu** in Safari, Chrome, Edge,
  Firefox and Orion. On iOS 16.3 and earlier, only Safari can install (MDN).
- **iOS/iPadOS 26 (Safari 26):** *every* site added to the Home Screen opens
  as a web app by default, with or without a manifest. Users can switch off
  the "Open as Web App" toggle (WebKit blog).
- **There is no install prompt event on iOS.** The app must detect iOS
  Safari when it isn't already standalone
  (`!matchMedia('(display-mode: standalone)').matches && !navigator.standalone`)
  and show a short, dismissible hint: "Tap Share → Add to Home Screen".
- Add `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`
  (180×180). iOS has long used it for the Home Screen icon. That's
  established practice rather than something in the MDN guide, so verify on
  a real device.
- Storage note: the notebook uses origin storage. The UI should offer
  "Export songs (JSON)" so users never depend on the browser keeping their
  data.

## Offline strategy (service worker)

Based on MDN's cache-first and network-first patterns:

| Request | Strategy | Reason |
| --- | --- | --- |
| App shell (HTML, CSS, JS, icons, manifest) | **Precache on `install`**, cache-first, versioned cache name (`hookline-v{n}`), old caches deleted on `activate` | Opens instantly and works offline |
| `/api/words?...` (our Datamuse proxy) | **Stale-while-revalidate** in a separate runtime cache capped at ~200 entries | Repeat lookups work offline. Rhymes rarely change |
| `/api/agents/*`, `/api/auth/*`, `/api/proposals/*` | **Network only, never cached** | Auth and agent responses must never be served stale or kept on the device |
| Navigation while offline with a cache miss | Fall back to cached `/offline.html` | Better than the browser's error page |

Update flow: when a new service worker is waiting, show a "New version,
tap to refresh" banner, then send `skipWaiting`. This matters because
approved agent changes redeploy the site (doc 04), and users should see them.

Background Sync, Background Fetch and Periodic Sync exist (MDN), but support
is limited outside Chromium. Hookline doesn't need them.

## When would we need a native wrapper such as Capacitor?

[Capacitor](https://capacitorjs.com/docs/) is "a cross-platform native
runtime" that you "drop into any existing web app" to ship it to the App
Store and Play Store with access to native APIs (its docs show local
notifications, geolocation and camera plugins).

| Need | PWA is enough? | Use Capacitor (or similar) |
| --- | --- | --- |
| Install icon, standalone window, offline notebook, rhyme lookup | ✅ Yes | — |
| Listing in the **Apple App Store** | ❌ | ✅ (MDN also names PWABuilder for packaging; it supports the iOS App Store) |
| Listing in **Google Play** | ⚠️ Possible via a Trusted Web Activity (MDN links Google's guide) | ✅ also works |
| Background audio recording of a melody idea, deep Files/Share-sheet integration on iOS, reliable local notifications, in-app purchases | ❌ or unreliable on iOS | ✅ |
| Low-latency audio or MIDI hardware access | Limited | ✅ native plugins |

**Recommendation:** ship as a PWA. Nothing in the MVP needs native APIs.
Reconsider Capacitor only if the project later adds voice-memo recording, an
App Store listing or in-app purchases. Keep the front end framework-free or
use a standard build output (`dist/`) so the later move is cheap, since
Capacitor wraps a built web directory.
