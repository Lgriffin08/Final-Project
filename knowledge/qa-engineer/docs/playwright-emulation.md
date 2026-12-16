# Playwright emulation

Source: https://playwright.dev/docs/emulation (read 2026-12-16)

- Device registry: `devices['Pixel 7']`, `devices['iPhone 15']`. These set user agent, viewport, `deviceScaleFactor`, `isMobile`, `hasTouch` and the default browser (iPhone → WebKit).
- Config projects:
  ```js
  projects: [
    { name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
    { name: 'iPhone 15', use: { ...devices['iPhone 15'] } },
  ]
  ```
  Override `viewport`/`isMobile` **after** spreading the device.
- `locale`, `timezoneId`, `permissions`, `geolocation`, `userAgent`.
- `colorScheme: 'dark' | 'light'`; `reducedMotion: 'reduce'`; `forcedColors: 'active'`; `contrast: 'more'`. Per page: `page.emulateMedia({...})`.
- `offline: true` in config, or `context.setOffline(true)` mid-test. It affects navigations, fetch and XHR.
- `javaScriptEnabled: false` to test no-JS fallbacks.
- Device emulation is not a real device. Real-device install checks stay on the release checklist.
