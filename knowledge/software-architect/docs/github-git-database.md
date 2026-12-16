# GitHub: committing several files at once

Sources:
- Contents API: https://docs.github.com/en/rest/repos/contents
- Git trees: https://docs.github.com/en/rest/git/trees
- Git commits: https://docs.github.com/en/rest/git/commits
- Git refs: https://docs.github.com/en/rest/git/refs
(read 2026-12-16)

- `PUT /repos/{o}/{r}/contents/{path}` makes **one commit per file**, and needs the current `sha` to update. Running it in parallel for several files can conflict.
- One atomic commit for N files:
  1. `GET /git/ref/heads/main` → head commit SHA.
  2. `GET /git/commits/{sha}` → its tree SHA.
  3. `POST /git/trees` with `base_tree` = that tree and entries `{path, mode: "100644", type: "blob", content}` (or `sha: null` to delete). **Without `base_tree`, every other file is deleted.**
  4. `POST /git/commits` with `message`, `tree`, `parents: [head]`.
  5. `PATCH /git/refs/heads/main` with `sha`, `force: false`. If main moved, this fails (422). Re-read and retry or report a conflict.
- Fine-grained token: "Contents" read and write on this one repository (D6).
