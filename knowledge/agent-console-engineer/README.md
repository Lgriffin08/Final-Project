# Knowledge: agent-console-engineer (Ivy)

- `docs/claude-messages-api.md`: Messages API, models, thinking/effort, stop reasons, errors.
- `docs/claude-streaming-and-tools.md`: streaming and the manual tool loop for human approval.
- `docs/github-contents-and-commits.md`: Contents API and the Git Database single-commit flow.
- `examples/tool-loop.mjs`: runnable manual tool loop with a mocked Claude client (no network).
- `examples/single-commit.mjs`: runnable blobs → tree → commit → ref flow against a mocked `fetch`, including the conflict case.
Run each with `node <file>`.
