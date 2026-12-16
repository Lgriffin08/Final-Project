# web.dev: installation on iOS and Android

Sources:
- https://web.dev/learn/pwa/installation
- https://web.dev/learn/pwa/installation-prompt
- https://webkit.org/blog/ (Safari 26 release notes on Home Screen web apps)
(read 2026-12-16)

iOS / iPadOS:
- There is no install prompt on iOS. People add the app from the **Share** menu → **Add to Home Screen** and can edit the name.
- Since iOS 16.4 this works from multiple browsers, not just Safari. In iOS/iPadOS 26 every site added to the Home Screen opens as a web app by default.
- Add `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">` (180×180). Without it iOS uses a screenshot as the icon.
- Only `standalone` is supported. `minimal-ui` falls back to a browser shortcut; `fullscreen` falls back to standalone.
- No badging or app shortcuts. So Hookline shows its own "Add to Home Screen" hint on iOS, dismissible and stored in localStorage.

Android:
- Chrome on devices with Google Mobile Services, and Samsung Internet on Samsung devices, mint a **WebAPK**. It appears in the launcher and Settings → Apps, can update its icon, and can't be installed twice.
- Other browsers (Firefox, Edge, Opera, Brave) create a **shortcut** with a browser badge.
- Chromium shows a mini-infobar or a richer dialog. `description` and `screenshots` appear in the richer dialog.
- `beforeinstallprompt` lets the app offer its own Install button.

Stores (only if needed later): Play via Trusted Web Activity (Bubblewrap/PWABuilder). The App Store needs a native wrapper such as Capacitor.
