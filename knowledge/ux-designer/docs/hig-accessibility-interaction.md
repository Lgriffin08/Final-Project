# Apple HIG: accessibility for interaction design

Source: https://developer.apple.com/design/human-interface-guidelines/accessibility (read 2026-12-16)

Principles: **intuitive**, **perceivable** (never rely on one channel), **adaptable** (respect system settings).

- **Sufficiently sized controls:** 44×44 pt on iOS. WCAG 2.2 2.5.8 requires at least 24×24 CSS px. Hookline uses 44.
- **Spacing matters as much as size:** about 12 pt around bezeled controls and 24 pt around unbezeled ones.
- **Simple gestures** for frequent actions. **Always offer an on-screen alternative** to a gesture (e.g. swipe-to-delete also has a Delete button).
- **Keyboard:** everything works with Full Keyboard Access. On the web: logical tab order, visible focus, no keyboard traps.
- **VoiceOver / Voice Control:** every control has a clear label that matches its visible text.
- **Cognitive:** keep actions simple and consistent. **Avoid auto-dismissing elements** on a timer. Prefer explicit dismissal (toasts with actions must stay until dismissed).
- **Motion:** honour Reduce Motion. Avoid fast or blinking animation.
- **Don't convey information by colour alone.**
- **Text size:** support enlargement to 200%.
