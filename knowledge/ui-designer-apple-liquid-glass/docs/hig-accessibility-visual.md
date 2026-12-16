# Apple HIG: accessibility for visual design

Sources:
- https://developer.apple.com/design/human-interface-guidelines/accessibility
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
(read 2026-12-16)

- **Contrast:** aim for WCAG minimums. 4.5:1 for normal text, 3:1 for large text (18 pt, or 14 pt bold) and for UI component boundaries and focus indicators.
- **Larger text:** let people enlarge text by at least 200%. Use relative units (`rem`) and layouts that reflow.
- **Weight matters:** thin fonts need larger sizes.
- **Prefer system colours** that adapt to Increase Contrast and dark mode. On the web: `prefers-contrast: more`, `prefers-color-scheme`.
- **Don't rely on colour alone.** Pair the Fit label colour with its text ("Strong") and an icon or shape.
- **Motion:** be cautious with fast or blinking animation. Honour Reduce Motion (`prefers-reduced-motion: reduce`): replace slides and zooms with fades or nothing.
- **Reduce Transparency** has no direct CSS media query everywhere. Use `prefers-reduced-transparency: reduce` where supported, and keep a solid-surface fallback.
- **Controls:** iOS recommends 44×44 pt touch targets. Spacing matters as much as size (about 12 pt padding around bezeled controls).
