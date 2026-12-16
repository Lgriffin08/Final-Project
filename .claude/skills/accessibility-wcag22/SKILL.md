---
name: accessibility-wcag22
description: "Hookline's accessibility bar (WCAG 2.2 AA): contrast including over translucent glass, reduced transparency and motion, focus, target size, screen readers, live regions. Use when designing, building or testing any UI."
user-invocable: false
---
# Accessibility: WCAG 2.2 AA

- **Contrast:** text ≥ 4.5:1 (large text ≥ 3:1), UI parts and focus rings ≥ 3:1. Measure text on glass against the worst-case backdrop.
- **Not colour alone:** the Fit badge shows number, label and icon. Errors use text, not just red.
- **Focus:** always visible (`:focus-visible` ring from the tokens). Never hidden under the tab bar or sheets (2.4.11). Logical order. Escape closes sheets and dialogs, and focus returns to the trigger.
- **Targets:** at least 24×24 CSS px (2.5.8). Aim for 44×44 on main controls.
- **Screen readers:** every control has a name. Rhyme results sit in `aria-live="polite"` with a summary ("24 rhymes for heart, best: part, 91 Strong"). Chat announces completed messages, not every token. Test with VoiceOver (iOS) and TalkBack (Android).
- **Preferences:** honour `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast: more`.
- **Timing:** the Roulette timer can be paused, extended and switched off (2.2.1).
- **Reflow and zoom:** works at 320 px wide and 200% zoom. Never `user-scalable=no`.
- **Forms:** visible labels and inline errors linked with `aria-describedby`. Approve needs confirmation (3.3.4).
- **Automated check:** `@axe-core/playwright` with tags `wcag2a, wcag2aa, wcag21aa, wcag22aa`. Zero violations. Then a manual pass.
