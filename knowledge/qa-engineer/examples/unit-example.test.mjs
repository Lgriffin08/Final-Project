// Unit test with mocked fetch. Run: node --test unit-example.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

async function findRhymes(word, fetchImpl = fetch) {
  if (word.trim().length < 2) return null;
  const r = await fetchImpl(`/api/words?mode=rhyme&word=${encodeURIComponent(word.trim().toLowerCase())}`);
  if (r.status === 429) throw Object.assign(new Error('rate limited'), { kind: 'rate_limited' });
  if (!r.ok) throw Object.assign(new Error('upstream'), { kind: 'upstream' });
  return (await r.json()).results;
}
const fake = (status, body) => async (url) => { fake.url = url; return { status, ok: status < 400, json: async () => body }; };

test('normalises the word and returns results', async () => {
  const res = await findRhymes(' Heart ', fake(200, { results: [{ word: 'part' }] }));
  assert.equal(fake.url, '/api/words?mode=rhyme&word=heart');
  assert.deepEqual(res, [{ word: 'part' }]);
});
test('too short → null, no request', async () => {
  fake.url = undefined;
  assert.equal(await findRhymes('a', fake(200, {})), null);
  assert.equal(fake.url, undefined);
});
test('429 maps to rate_limited', async () => {
  await assert.rejects(findRhymes('heart', fake(429, {})), { kind: 'rate_limited' });
});
