# GitHub REST: contents and commits

Sources:
- https://docs.github.com/en/rest/repos/contents
- https://docs.github.com/en/rest/git/trees
- https://docs.github.com/en/rest/git/commits
- https://docs.github.com/en/rest/git/refs
(API version header `X-GitHub-Api-Version: 2026-03-10`, read 2026-12-16)

Headers on every call:
- `Authorization: Bearer $GITHUB_TOKEN`
- `Accept: application/vnd.github+json`
- `X-GitHub-Api-Version`
- `User-Agent: hookline-console`

Get a file: `GET /repos/{o}/{r}/contents/{path}?ref=main` returns `{content (base64), sha, encoding}`. Files over 1 MB need the raw media type.

Update one file: `PUT /repos/{o}/{r}/contents/{path}` with body `{message, content: base64, sha (required when updating), branch}`. That's one commit per file, and it conflicts if run in parallel.

Atomic multi-file commit (Hookline's approve):
1. `GET /git/ref/heads/main` → `object.sha` (head).
2. `GET /git/commits/{head}` → `tree.sha`.
3. `POST /git/trees` `{base_tree, tree:[{path, mode:"100644", type:"blob", content}]}`. Use either `content` or `sha`, never both. `sha:null` deletes. Omitting `base_tree` deletes every other file.
4. `POST /git/commits` `{message, tree, parents:[head]}`.
5. `PATCH /git/refs/heads/main` `{sha, force:false}`. A 422 means main moved: report a conflict, don't force.

Status codes: 201 created, 403 forbidden (token scope), 404 (wrong repo or no access), 409 conflict, 422 validation or not fast-forward.
Token: fine-grained, this repo only, Contents read/write (D6).
