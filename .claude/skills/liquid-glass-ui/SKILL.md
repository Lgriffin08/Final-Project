---
name: liquid-glass-ui
description: "Hookline's visual design in an Apple Liquid Glass-inspired style: translucent materials, depth, colour, typography, motion and design tokens, with solid fallbacks for accessibility. Use for visual design, tokens and styling."
user-invocable: false
---
# Liquid Glass-inspired visual design

Inspiration only. Use original icons, no Apple fonts bundled, no Apple trademarks.

- **Materials:** glass surfaces for bars, sheets and floating controls only, never for body text areas. `background: color-mix(in srgb, var(--surface) 62%, transparent); backdrop-filter: blur(24px) saturate(160%);` plus a 1px inner highlight border and a soft shadow for depth.
- **Fallbacks (required):** under `@supports not (backdrop-filter: blur(1px))` **or** `@media (prefers-reduced-transparency: reduce)`, use a solid `var(--surface)`. Text on glass must still pass 4.5:1 against the *worst-case* background behind it. When it doesn't, increase the opacity.
- **Colour:** a deep "late-night studio" base with content-led colour and one vivid accent for primary actions and the Strong badge. Every token pair has a contrast ratio noted in `tokens.css`.
- **Type:** `font-family: -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif;`. A clear scale (large title, title, body, caption) in rem.
- **Shape and depth:** generous radii (16–28px), concentric corners for nested elements, layered elevation for tab bar, sheets and toasts.
- **Motion:** fluid and short (150–300 ms), spring-like easing. Disable non-essential motion under `prefers-reduced-motion`.
- **Fit badge:** number plus label plus icon. Strong, Good and Stretch differ by more than colour.
- **Deliverables:** `public/styles/tokens.css`, `public/styles/base.css`, component styles, and notes in `docs/design/visual.md`.
