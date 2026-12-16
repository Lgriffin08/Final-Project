// Manual tool loop with human approval, using a mocked Claude client. Run: node tool-loop.mjs
import assert from 'node:assert/strict';

// --- mock that behaves like client.messages.create() ---
function mockClient(script) {
  let i = 0;
  return { messages: { create: async (req) => { mockClient.last = req; return script[i++]; } } };
}
const script = [
  { stop_reason: 'tool_use', content: [
    { type: 'text', text: 'Let me read the file.' },
    { type: 'tool_use', id: 'tu_1', name: 'read_file', input: { path: 'public/index.html' } }] },
  { stop_reason: 'tool_use', content: [
    { type: 'tool_use', id: 'tu_2', name: 'propose_change', input: { summary: 'Fix title', files: [{ path: 'public/index.html', content: '<title>Hookline</title>' }] } }] },
  { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Proposal ready for your approval.' }] },
];

const proposals = [];
const tools = {
  read_file: ({ path }) => { if (!path.startsWith('public/')) throw new Error('path not allowed'); return '<title>Hookln</title>'; },
  propose_change: ({ summary, files }) => { proposals.push({ summary, files, status: 'pending' }); return 'recorded; awaiting human approval'; },
};

export async function runAgent(client, userText, maxTurns = 8) {
  const messages = [{ role: 'user', content: userText }];
  for (let turn = 0; turn < maxTurns; turn++) {
    const res = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 4000, messages, tools: [] });
    if (res.stop_reason === 'end_turn') return res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') throw new Error(res.stop_reason);
    messages.push({ role: 'assistant', content: res.content }); // unchanged
    const results = [];
    for (const b of res.content.filter((b) => b.type === 'tool_use')) {
      try { results.push({ type: 'tool_result', tool_use_id: b.id, content: String(tools[b.name](b.input)) }); }
      catch (e) { results.push({ type: 'tool_result', tool_use_id: b.id, content: e.message, is_error: true }); }
    }
    messages.push({ role: 'user', content: results });
  }
  throw new Error('turn limit');
}

const reply = await runAgent(mockClient(script), 'Fix the typo in the title');
assert.equal(reply, 'Proposal ready for your approval.');
assert.equal(proposals.length, 1);
assert.equal(proposals[0].status, 'pending'); // nothing committed without Approve
const last = mockClient.last.messages;
assert.equal(last.at(-1).content[0].tool_use_id, 'tu_2'); // results paired by id
assert.equal(last.length, 5); // user, assistant, tool_result, assistant, tool_result
console.log('OK: tool loop ran 3 turns, recorded 1 pending proposal, committed nothing');
