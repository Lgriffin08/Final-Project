# Accessibility testing with axe

Sources:
- https://playwright.dev/docs/accessibility-testing
- https://www.w3.org/TR/WCAG22/
(read 2026-12-16)

```js
import AxeBuilder from '@axe-core/playwright';
const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze();
expect(results.violations).toEqual([]);
```
- Scope with `.include('#results')` or `.exclude(...)`. `.disableRules([...])` only with a written reason and an issue link; never to get green.
- Scan every state: empty, loading, results, error, offline, console locked/unlocked.
- Automated scans catch only part of WCAG. Also test keyboard order and focus visibility (2.4.7, 2.4.11 Focus Not Obscured), target size at least 24×24 CSS px (2.5.8), text resize, and screen-reader names by hand.
- Use role-based locators (`getByRole('button', { name: 'Find rhymes' })`). If a locator can't find something by role and name, assistive tech probably can't either.
