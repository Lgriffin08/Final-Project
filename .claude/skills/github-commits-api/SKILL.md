---
name: github-commits-api
description: "Committing approved Agent Console changes to Hookline's main branch through GitHub's REST API with a fine-grained token: Git Database single-commit flow, conflict handling, token scope. Use when building or reviewing the approve flow."
user-invocable: false
---
# GitHub commits from a Netlify Function

Token: a **fine-grained PAT (D6)** for only `lgriffin08/final-project`, with **Contents: read and write** and nothing else (no Workflows, no Administration), and an expiration date. Read from `process.env.GITHUB_TOKEN`. Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`.

## Approve → one commit on `main` (D4: straight to main)
1. `GET /repos/{o}/{r}/git/ref/heads/main` → `sha`. If it isn't the proposal's `baseSha` → **409 "main moved; regenerate"**.
2. `GET /repos/{o}/{r}/git/commits/{baseSha}` → `tree.sha`.
3. For each file: `POST /git/blobs {content, encoding:"utf-8"}` → blob sha. Deletes become tree entries with `sha: null`.
4. `POST /git/trees {base_tree, tree:[{path, mode:"100644", type:"blob", sha}]}`.
5. `POST /git/commits {message, tree, parents:[baseSha]}`.
6. `PATCH /git/refs/heads/main {sha: newCommit, force: false}`. A 422 here means main moved → return 409.
Netlify's continuous deploy publishes the new commit on `main`.

## Simple single-file fallback
`PUT /repos/{o}/{r}/contents/{path}` with `message`, Base64 `content`, the current `sha` (required when updating) and `branch:"main"`. It makes one commit per file, so each file triggers its own deploy. Never run it in parallel with the delete endpoint.

## Rules
- Re-check the path allow-list immediately before step 3, even if the proposal passed it before.
- Commit message: `agent(<name>): <summary>` plus a `Proposal: <id>` trailer.
- Never force, never touch other branches, never log the token.
