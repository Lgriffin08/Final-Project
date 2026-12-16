// Check a manifest against Chromium installability rules (MDN). Run: node check-manifest.mjs manifest.webmanifest
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export function checkManifest(m) {
  const problems = [];
  if (!m.name && !m.short_name) problems.push('name or short_name required');
  if (!m.start_url) problems.push('start_url required');
  const display = [m.display, ...(m.display_override || [])];
  if (!display.some((d) => ['fullscreen', 'standalone', 'minimal-ui', 'window-controls-overlay'].includes(d))) problems.push('display must be standalone/fullscreen/minimal-ui');
  const sizes = (m.icons || []).flatMap((i) => String(i.sizes || '').split(' '));
  for (const s of ['192x192', '512x512']) if (!sizes.includes(s)) problems.push(`icon ${s} required`);
  if (m.prefer_related_applications === true) problems.push('prefer_related_applications must be false/absent');
  const warnings = [];
  if (!m.id) warnings.push('id recommended');
  if (!(m.icons || []).some((i) => (i.purpose || '').includes('maskable'))) warnings.push('maskable icon recommended');
  if (m.display === 'minimal-ui') warnings.push('iOS treats minimal-ui as a browser shortcut');
  return { ok: problems.length === 0, problems, warnings };
}

const file = process.argv[2] ?? new URL('./manifest.webmanifest', import.meta.url);
const good = checkManifest(JSON.parse(readFileSync(file, 'utf8')));
console.log(good);
assert.ok(good.ok);
const bad = checkManifest({ name: 'x', display: 'browser', icons: [{ sizes: '192x192' }] });
assert.deepEqual(bad.problems, ['start_url required', 'display must be standalone/fullscreen/minimal-ui', 'icon 512x512 required']);
console.log('OK: example manifest is installable; broken manifest reports 3 problems');
