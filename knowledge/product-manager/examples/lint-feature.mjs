// Minimal Gherkin lint: each scenario has Given → When → Then in order. Run: node lint-feature.mjs file.feature
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export function lint(text) {
  const problems = []; let cur = null; let bg = [];
  const finish = () => {
    if (!cur) return;
    const seq = [...bg, ...cur.steps];
    const order = seq.filter((k) => k !== 'And' && k !== 'But');
    for (const k of ['When', 'Then']) if (!order.includes(k)) problems.push(`${cur.name}: missing ${k}`);
    if (!order.includes('Given')) problems.push(`${cur.name}: missing Given`);
    const idx = (k) => order.indexOf(k);
    if (idx('When') > -1 && idx('Then') > -1 && idx('Then') < idx('When')) problems.push(`${cur.name}: Then before When`);
    if (cur.outline && !cur.examples) problems.push(`${cur.name}: outline without Examples`);
    cur = null;
  };
  let inBackground = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (/^(Scenario Outline|Scenario Template|Scenario|Example):/.test(line)) { finish(); inBackground = false; cur = { name: line, steps: [], outline: /Outline|Template/.test(line) }; }
    else if (/^Rule:/.test(line)) { finish(); bg = []; inBackground = false; }
    else if (/^Background:/.test(line)) { finish(); bg = []; inBackground = true; }
    else if (/^(Examples|Scenarios):/.test(line) && cur) cur.examples = true;
    else { const m = line.match(/^(Given|When|Then|And|But) /); if (m) (inBackground ? bg : cur?.steps)?.push(m[1]); }
  }
  finish();
  return problems;
}

const file = process.argv[2] ?? new URL('./story-find-rhymes.feature', import.meta.url);
const problems = lint(readFileSync(file, 'utf8'));
console.log(problems.length ? problems : 'no problems');
assert.deepEqual(problems, []);
assert.deepEqual(lint('Scenario: bad\n  Then x\n  When y\n  Given z\n'), ['Scenario: bad: Then before When']);
assert.deepEqual(lint('Scenario: no when\n  Given a\n  Then b\n'), ['Scenario: no when: missing When']);
console.log('OK: example feature is well-formed; bad scenarios are caught');
