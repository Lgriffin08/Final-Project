# Apple HIG: Materials and Liquid Glass

Source: https://developer.apple.com/design/human-interface-guidelines/materials (read 2026-12-16)

- **Liquid Glass** is a dynamic material for the controls and navigation layer that floats above content (tab bars, toolbars, sheets, buttons). It blurs and reflects what's behind it.
- **Don't use Liquid Glass in the content layer.** It works best as a clear separation between interactive elements and content. For content, use standard materials.
- **Use it sparingly.** Standard components get it automatically. On custom controls, overuse distracts from the content it's meant to highlight.
- Two variants: **regular** (default, adaptive, more legible) and **clear** (more transparent). Use clear **only over visually rich backgrounds** (photos, video), and add a dimming layer if text sits on it.
- Standard materials (ultra-thin, thin, regular, thick): choose by semantic meaning and use, not by the colour they seem to give. System settings change their look.
- Use **vibrant** foreground colours on materials for legibility. Consider contrast and separation when combining blur and vibrancy.
- Related: tab bars on iOS float above content on a Liquid Glass background (https://developer.apple.com/design/human-interface-guidelines/tab-bars). Avoid giving tab labels a colour similar to the content behind them.

Web translation for Hookline: glass only on the tab bar, top bar, sheets and floating buttons. Lists, results and the notebook sit on solid surfaces.
