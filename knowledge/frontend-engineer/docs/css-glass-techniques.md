# CSS glass techniques

Sources:
- MDN backdrop-filter: https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
- MDN prefers-reduced-transparency: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency
- MDN @supports: https://developer.mozilla.org/en-US/docs/Web/CSS/@supports
(read 2026-12-16)

- `backdrop-filter: blur(20px) saturate(180%)` blurs what's behind an element with a translucent background. It is widely supported, and Safari uses it unprefixed in current versions. Keep `-webkit-backdrop-filter` for older iOS.
- Always pair it with a translucent `background-color`. Without one the blur doesn't show.
- Fallbacks:
  - `@supports not (backdrop-filter: blur(1px))` → an opaque surface.
  - `@media (prefers-reduced-transparency: reduce)` → an opaque surface.
  - `@media (prefers-contrast: more)` → an opaque surface plus a visible border.
  - `@media (forced-colors: active)` → system colours (`Canvas`, `CanvasText`) and a border.
- Performance: blur is costly. Limit it to a few fixed elements (tab bar, top bar, sheet). Never put it on long scrolling lists.
- Highlights: a 1 px inner border (`box-shadow: inset 0 0 0 1px rgb(255 255 255 / .18)`) and a soft outer shadow suggest depth.
- Contrast over glass must hold for the **worst-case** backdrop. Check text colour against the glass tint composited over both pure black and pure white content (see `examples/contrast-check.mjs`).
