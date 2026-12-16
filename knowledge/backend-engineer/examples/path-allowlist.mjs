// Proposal path allow-list: default deny, deny wins. Run: node path-allowlist.mjs
import assert from 'node:assert/strict';
import { posix } from 'node:path';

const ALLOW = [/^public\//, /^docs\//, /^tests\//, /^knowledge\//];
const DENY = [/^netlify\//, /^netlify\.toml$/, /^\.claude\//, /^\.github\//, /^scripts\//, /^package(-lock)?\.json$/,
  /^public\/sw\.js$/, /^public\/console\.html$/, /^public\/src\/console\//, /(^|\/)\.env/];
const MAX_FILES = 10, MAX_BYTES = 100 * 1024;

export function checkPath(raw) {
  if (typeof raw !== 'string' || !raw || raw.includes('\0') || raw.includes('\\')) return 'invalid';
  if (raw.startsWith('/') || /^[a-z]:/i.test(raw)) return 'absolute';
  const norm = posix.normalize(raw);
  if (norm !== raw || norm.startsWith('..') || norm.split('/').includes('..')) return 'traversal';
  if (DENY.some((re) => re.test(norm))) return 'denied';
  return ALLOW.some((re) => re.test(norm)) ? 'ok' : 'not-allowed';
}

export function checkProposal(files) {
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) return 'too-many-files';
  if (files.reduce((n, f) => n + Buffer.byteLength(f.content ?? ''), 0) > MAX_BYTES) return 'too-large';
  for (const f of files) { const r = checkPath(f.path); if (r !== 'ok') return `${f.path}: ${r}`; }
  return 'ok';
}

const cases = {
  'public/index.html': 'ok', 'docs/design/flows.md': 'ok',
  'public/sw.js': 'denied', 'public/src/console/app.js': 'denied', 'netlify/functions/approve.mts': 'denied',
  '.claude/agents/orchestrator.md': 'denied', 'package.json': 'denied', 'public/.env': 'denied',
  'public/../netlify.toml': 'traversal', '../etc/passwd': 'traversal', 'public/./a.js': 'traversal',
  '/etc/passwd': 'absolute', 'C:/x': 'absolute', 'public\\x.js': 'invalid', 'README.md': 'not-allowed',
};
for (const [p, want] of Object.entries(cases)) assert.equal(checkPath(p), want, p);
assert.equal(checkProposal([{ path: 'public/a.js', content: 'x' }]), 'ok');
assert.equal(checkProposal(Array.from({ length: 11 }, (_, i) => ({ path: `public/${i}.js`, content: '' }))), 'too-many-files');
assert.equal(checkProposal([{ path: 'public/a.js', content: 'x'.repeat(MAX_BYTES + 1) }]), 'too-large');
console.log(`OK: ${Object.keys(cases).length} path cases + 3 proposal cases`);
