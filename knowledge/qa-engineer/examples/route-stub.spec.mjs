// Playwright library-mode test: stub /api/words, emulate Pixel 7, check offline. Run: node route-stub.spec.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import http from 'node:http';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Find</title>
<label>Word <input id="w" value="heart"></label><button id="go">Find rhymes</button><ul id="out" aria-live="polite"></ul>
<script type="module">
document.getElementById('go').onclick = async () => {
  const out = document.getElementById('out');
  try {
    const r = await fetch('/api/words?mode=rhyme&word=' + encodeURIComponent(w.value));
    const d = await r.json();
    out.innerHTML = d.results.map(x => '<li>' + x.word + ' · ' + x.fit + ' ' + x.label + '</li>').join('');
  } catch { out.textContent = "You're offline."; }
};
</script></html>`;
const srv = http.createServer((q, s) => { s.writeHead(q.url === '/' ? 200 : 501, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(q.url === '/' ? PAGE : ''); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}`;

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'] });
const page = await context.newPage();
const seen = [];
await page.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort())); // no real network
await page.route('**/api/words*', (r) => { seen.push(r.request().url()); return r.fulfill({ json: { results: [{ word: 'part', fit: 91, label: 'Strong' }, { word: 'impart', fit: 70, label: 'Good' }] } }); });
await page.goto(base);
assert.equal(page.viewportSize().width, devices['Pixel 7'].viewport.width);
await page.getByRole('button', { name: 'Find rhymes' }).click();
await page.getByText('part · 91 Strong').waitFor();
assert.equal(await page.locator('#out li').count(), 2);
assert.match(seen[0], /mode=rhyme&word=heart/);

await context.setOffline(true);
await page.unroute('**/api/words*');
await page.getByRole('button', { name: 'Find rhymes' }).click();
await page.getByText("You're offline.").waitFor();
await browser.close(); srv.close();
console.log('OK: stubbed results rendered on Pixel 7 emulation; offline message shown');
