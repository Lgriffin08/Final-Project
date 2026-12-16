---
name: frontend-vanilla
description: "Hookline front-end conventions: semantic HTML, modern CSS with design tokens, framework-free ES modules, no inline scripts, performance budget. Use when writing anything in public/."
user-invocable: false
---
# Front-end conventions (no framework)

- Files: `public/*.html`, `public/src/**/*.js` (ES modules via `<script type="module" src>`), `public/styles/*.css`. **No inline `<script>` or `style=`**, because the CSP forbids them.
- HTML: real elements (`button`, `nav`, `main`, `dialog`, `label`, `output`), one `h1` per view, `lang="en"`.
- CSS: use only the tokens in `public/styles/tokens.css` (no raw hex values in components). Mobile first, then larger screens. Use logical properties. Respect `env(safe-area-inset-*)`.
- JS: small modules with one job each. `lib/` holds pure, testable logic (no DOM). `ui/` holds DOM code. Don't add globals.
- Data: only `fetch('/api/...')`. Show loading, empty, error and offline states for every request.
- Build text with `textContent`, never `innerHTML` with data. Agent chat output is rendered as text (escaped). Diffs are rendered as escaped `<pre>`.
- Performance budget: under 100 KB of JS gzipped for the main app, Largest Contentful Paint under 2.5 s on a mid-range phone, no layout shift from results.
