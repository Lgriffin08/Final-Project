// Build a normalised Datamuse URL from validated user input. Run: node build-query.mjs
import assert from 'node:assert/strict';

const MODES = { rhyme: 'rel_rhy', near: 'rel_nry', sounds: 'sl', means: 'ml' };
const WORD_RE = /^[a-z][a-z' -]{0,39}$/;

export function buildQuery({ mode, word, max = 50 }, apiKey) {
  const w = String(word ?? '').trim().toLowerCase();
  if (!MODES[mode]) throw new RangeError('bad mode');
  if (!WORD_RE.test(w)) throw new RangeError('bad word');
  const n = Math.min(100, Math.max(1, Number(max) | 0));
  const u = new URL('https://api.datamuse.com/words');
  u.searchParams.set(MODES[mode], w); // fixed order → good CDN cache keys
  u.searchParams.set('md', 'fsp');
  u.searchParams.set('max', String(n));
  if (apiKey) u.searchParams.set('key', apiKey); // added server-side only; parameter name per Datamuse key docs once issued
  return u.toString();
}

assert.equal(buildQuery({ mode: 'rhyme', word: '  Heart ' }), 'https://api.datamuse.com/words?rel_rhy=heart&md=fsp&max=50');
assert.equal(buildQuery({ mode: 'near', word: 'heart', max: 5000 }), 'https://api.datamuse.com/words?rel_nry=heart&md=fsp&max=100');
for (const bad of [{ mode: 'x', word: 'a' }, { mode: 'rhyme', word: '' }, { mode: 'rhyme', word: '<script>' }, { mode: 'rhyme', word: 'a'.repeat(41) }])
  assert.throws(() => buildQuery(bad), RangeError);
console.log('OK: query builder normalises input and rejects bad input');
