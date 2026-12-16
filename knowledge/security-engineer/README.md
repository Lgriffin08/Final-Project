# Knowledge: security-engineer (Rook)

- `docs/owasp-password-storage.md`: hashing the console password.
- `docs/owasp-session-and-csrf.md`: cookie session and CSRF rules.
- `docs/owasp-llm01-prompt-injection.md`: prompt-injection risks and defences for the Agent Console.
- `docs/github-fine-grained-pat.md`: token scope for the approve flow.
- `examples/scrypt-password.mjs`: runnable scrypt hash and verify with OWASP parameters.
- `examples/signed-session.mjs`: runnable HMAC-signed session cookie with expiry and tamper checks.
- `examples/path-allowlist.mjs`: runnable path allow-list against traversal and denied-path attacks.
Run each with `node <file>`.
