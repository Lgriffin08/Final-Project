// Fit score from docs/01-use-case-and-scoring.md. Run: node fit-score.mjs
import assert from 'node:assert/strict';

const RHYME_QUALITY = { rel_rhy: 1.0, rel_nry: 0.6, sl: 0.4 };
const clamp = (x) => Math.max(0, Math.min(1, x));

export function fit(c, { wanted, maxScore, wantedPos }) {
  const freq = Number((c.tags || []).find((t) => t.startsWith('f:'))?.slice(2) ?? 0);
  const firstPos = (c.tags || []).find((t) => ['n', 'v', 'adj', 'adv'].includes(t)); // most popular POS comes first
  const rhymeQuality = RHYME_QUALITY[c.source] ?? 0;
  const syllableMatch = Math.max(0, 1 - Math.abs((c.numSyllables ?? wanted) - wanted) / 3);
  const familiarity = clamp(Math.log10(freq + 1) / Math.log10(1001));
  const relevance = maxScore > 0 ? c.score / maxScore : 0;
  const posMatch = !wantedPos || firstPos === wantedPos ? 1 : 0.5; // doc 01: first tag vs target's
  const raw = 100 * (0.35 * rhymeQuality + 0.25 * syllableMatch + 0.2 * familiarity + 0.1 * relevance + 0.1 * posMatch);
  return Math.round(raw * 100) / 100;
}
export const label = (s) => (s >= 80 ? 'Strong' : s >= 50 ? 'Good' : 'Stretch');

// Fixtures: real Datamuse values for rel_rhy=heart&md=fsp (2026-12-16), wanted = 1 syllable.
const ctx = { wanted: 1, maxScore: 63035, wantedPos: 'n' }; // 'heart' is a noun
const part = { word: 'part', score: 23055, numSyllables: 1, tags: ['n', 'v', 'adj', 'adv', 'f:382.256420'], source: 'rel_rhy' };
const impart = { word: 'impart', score: 63035, numSyllables: 2, tags: ['v', 'f:2.140931'], source: 'rel_rhy' };

const p = fit(part, ctx), i = fit(impart, ctx);
console.log('part  ', p, label(p));
console.log('impart', i, label(i));
assert.equal(Math.round(p), 91);
assert.equal(Math.round(i), 70);
assert.equal(label(p), 'Strong');
assert.equal(label(i), 'Good');
assert.equal(label(49.99), 'Stretch');
console.log('OK: fixtures match docs/01 (part ≈ 91, impart ≈ 70)');
