# ADR 001: Approve makes one commit through the GitHub Git Database API

- Status: accepted
- Date: 2026-12-16
- Deciders: software-architect (Ada). Follows lead decisions D4 (commit straight to `main`) and D6 (fine-grained token).
- Contract: [api.md §6.7](../api.md#67-post-apiproposalsidapprove)

## Context

An approved proposal can touch up to 10 files. Under D4 it goes straight to
`main`, and every push to `main` triggers a Netlify build and deploy. GitHub
offers two ways to write files with a fine-grained token that has Contents
read and write:

- The **contents API** (`PUT /repos/{o}/{r}/contents/{path}`) makes **one
  commit per file**. GitHub warns that it conflicts with the delete endpoint
  if both are called in parallel.
- The **Git Database API** (blobs, trees, commits, refs) can build any
  number of file changes into one commit, then move the branch ref.

## Decision

Approve uses the Git Database API and makes **exactly one commit**:

1. Read `refs/heads/main`. If it isn't the proposal's `baseSha`, return
   `409 main_moved`.
2. One `POST /git/blobs` per created or updated file.
3. One `POST /git/trees` with `base_tree` = the tree of `baseSha`. Deletes are
   entries with `sha: null`.
4. One `POST /git/commits` with `parents: [baseSha]`. Store its SHA as
   `pendingCommitSha` before the next step.
5. `PATCH /git/refs/heads/main` with `force: false`. A `422` (not a
   fast-forward) becomes `409 main_moved`.

Approve is idempotent. An `approved` proposal returns its stored commit, and
an `approving` record blocks a second concurrent approve for 60 s. After a
crash, `pendingCommitSha` lets a retry see that the ref already moved and
finish without making a second commit.

## Consequences

- One approve gives one commit and **one Netlify build**. An approve that
  fails part-way leaves no partial change on `main`: blobs, trees and
  commits that no ref points to are harmless, and GitHub eventually
  garbage-collects them.
- Two racing approves can't both land. The second `PATCH` isn't a
  fast-forward, so GitHub refuses it without force.
- It costs about N + 4 GitHub calls (N ≤ 10), well under the 45 s budget
  inside the 60 s sync limit.
- Code is a little more involved than the contents API. It lives in one
  module (`_shared/github.ts`, `commitFiles`) with function tests that check
  "one tree, one commit, `force: false`".
- Works with branch protection that blocks force-pushes and deletion
  (recommended in doc 04 §5.2). It would **not** work if branch protection
  required pull requests on `main`. That conflicts with D4, so the lead
  shouldn't turn that rule on.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Contents API, one `PUT` per file | N commits and N builds per approve. Partial failure leaves `main` half-changed. Parallel calls conflict. It stays the documented fallback for single-file proposals only |
| Agent branch plus a pull request | Ruled out by D4 |
| Force-push the ref | Could overwrite newer work on `main`. Never allowed |
| Build trigger through a build hook | Not needed. Git continuous deployment builds the push. A hook stays the fallback if Git-triggered builds are off (doc 03) |
