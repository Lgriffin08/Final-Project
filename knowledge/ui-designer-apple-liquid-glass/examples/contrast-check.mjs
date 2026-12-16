// WCAG contrast, including text over a translucent glass tint on the worst-case backdrop. Run: node contrast-check.mjs
import assert from 'node:assert/strict';

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const over = (fg, alpha, bg) => fg.map((c, i) => Math.round(c * alpha + bg[i] * (1 - alpha)));

// Glass worst case: the tint composited over pure black and pure white content.
export function glassWorstCase(text, tint, alpha) {
  return Math.min(ratio(text, over(tint, alpha, [0, 0, 0])), ratio(text, over(tint, alpha, [255, 255, 255])));
}

assert.equal(ratio(hex('#000000'), hex('#ffffff')).toFixed(1), '21.0');
assert.equal(ratio(hex('#777777'), hex('#ffffff')).toFixed(2), '4.48'); // famous near-miss
const good = glassWorstCase(hex('#ffffff'), hex('#16161e'), 0.72);
const weak = glassWorstCase(hex('#ffffff'), hex('#16161e'), 0.35);
console.log(`white on tint α=0.72: worst ${good.toFixed(2)}:1  (${good >= 4.5 ? 'pass' : 'fail'} AA)`);
console.log(`white on tint α=0.35: worst ${weak.toFixed(2)}:1  (${weak >= 4.5 ? 'pass' : 'fail'} AA)`);
assert.ok(good >= 4.5, 'glass.css tint must pass AA on any backdrop');
assert.ok(weak < 4.5, 'too-clear glass must fail');
console.log('OK: contrast math matches WCAG; glass.css tint passes AA on the worst case');
