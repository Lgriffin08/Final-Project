// Run: node sw-routing.test.mjs  (loads sw-strategies.js in a vm sandbox, like a classic worker script)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const sandbox = { module: { exports: {} }, URL };
vm.runInNewContext(readFileSync(new URL('./sw-strategies.js', import.meta.url), 'utf8'), sandbox);
const { route } = sandbox.module.exports;
const o = 'https://hookline.example';
assert.equal(route('GET', `${o}/`, o), 'cache-first');
assert.equal(route('GET', `${o}/api/words?mode=rhyme&word=heart`, o), 'network-first');
assert.equal(route('POST', `${o}/api/words`, o), 'passthrough');
assert.equal(route('GET', `${o}/api/agents`, o), 'passthrough');
assert.equal(route('GET', `${o}/api/auth/session`, o), 'passthrough');
assert.equal(route('GET', `${o}/console.html`, o), 'passthrough');
assert.equal(route('GET', 'https://api.datamuse.com/words', o), 'passthrough');
console.log('OK: 7 routing cases (console and auth never cached)');
