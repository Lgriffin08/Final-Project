# Keeping HIG-style flows usable on Android

Sources:
- Material 3 navigation bar: https://m3.material.io/components/navigation-bar/guidelines
- MDN: https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event (back navigation in SPAs)
- web.dev install patterns: https://web.dev/learn/pwa/installation
(read 2026-12-16)

- A bottom navigation bar with 3-5 destinations is native on Android too (Material "navigation bar"). The same four tabs work on both platforms.
- **System Back:** Android users press Back or swipe from the edge. Each tab switch and each sheet open should push history state, so Back closes the sheet or returns to the previous tab instead of leaving the app.
- Touch targets: Material recommends 48×48 dp. Use 48 px where the layout allows (it also satisfies 44 pt).
- Install: Android Chrome can show its own install prompt. Offer an "Install" button through `beforeinstallprompt`. On iOS, show Share → Add to Home Screen instructions instead.
- Don't rely on iOS-only gestures (edge swipe back inside the app) without a visible Back button.
