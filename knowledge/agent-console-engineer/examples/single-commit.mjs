// Atomic multi-file commit via the Git Database API, against a mocked fetch. Run: node single-commit.mjs
import assert from 'node:assert/strict';

export async function commitFiles({ fetch, owner, repo, token, branch = 'main', message, files }) {
  const api = (path, init = {}) => fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10', 'User-Agent': 'hookline-console' },
  }).then(async (r) => ({ status: r.status, body: await r.json() }));
  const ref = await api(`/git/ref/heads/${branch}`);
  const head = ref.body.object.sha;
  const commit = await api(`/git/commits/${head}`);
  const tree = await api('/git/trees', { method: 'POST', body: JSON.stringify({
    base_tree: commit.body.tree.sha, // without this, every other file would be deleted
    tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', content: f.content })) }) });
  const created = await api('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.body.sha, parents: [head] }) });
  const upd = await api(`/git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: created.body.sha, force: false }) });
  if (upd.status === 422) return { ok: false, conflict: true };
  return { ok: upd.status === 200, sha: created.body.sha };
}

// --- mock GitHub ---
function mockGitHub({ moveMainBeforePatch = false } = {}) {
  const calls = [];
  let main = 'c0';
  const fetch = async (url, init = {}) => {
    const path = new URL(url).pathname.replace(/^\/repos\/o\/r/, '');
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method ?? 'GET', path, body, auth: init.headers.Authorization });
    const json = (status, b) => ({ status, json: async () => b });
    if (path === '/git/ref/heads/main') return json(200, { object: { sha: main } });
    if (path === '/git/commits/c0') return json(200, { tree: { sha: 't0' } });
    if (path === '/git/trees') return json(201, { sha: 't1' });
    if (path === '/git/commits') { if (moveMainBeforePatch) main = 'c9'; return json(201, { sha: 'c1' }); }
    if (path === '/git/refs/heads/main') {
      if (body.parentsCheck === undefined && main !== 'c0') return json(422, { message: 'Update is not a fast forward' });
      main = body.sha; return json(200, { object: { sha: main } });
    }
    return json(404, {});
  };
  return { fetch, calls, head: () => main };
}

const files = [{ path: 'public/index.html', content: 'a' }, { path: 'docs/x.md', content: 'b' }];
const gh = mockGitHub();
const res = await commitFiles({ fetch: gh.fetch, owner: 'o', repo: 'r', token: 'test-token', message: 'Approve proposal p1', files });
assert.deepEqual(res, { ok: true, sha: 'c1' });
assert.equal(gh.head(), 'c1');
const treeCall = gh.calls.find((c) => c.path === '/git/trees');
assert.equal(treeCall.body.base_tree, 't0');
assert.equal(treeCall.body.tree.length, 2); // both files in ONE commit
assert.equal(gh.calls.find((c) => c.method === 'PATCH').body.force, false);

const gh2 = mockGitHub({ moveMainBeforePatch: true });
assert.deepEqual(await commitFiles({ fetch: gh2.fetch, owner: 'o', repo: 'r', token: 't', message: 'm', files }), { ok: false, conflict: true });
console.log(`OK: ${gh.calls.length} API calls, 2 files in 1 commit; moved main reported as conflict`);
