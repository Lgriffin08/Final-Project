# OWASP LLM01:2025 Prompt Injection

Source: https://genai.owasp.org/llmrisk/llm01-prompt-injection/ (read 2026-12-16)

- **Direct** injection: the user's own input changes model behaviour. **Indirect** injection: content the model reads (files, web pages, tool results) carries instructions.
- Mitigations listed by OWASP:
  1. Constrain model behaviour in the system prompt.
  2. Define and validate expected output formats.
  3. Filter input and output.
  4. Least privilege for anything the model can trigger.
  5. **Require human approval for high-risk actions.**
  6. Segregate and label external content.
  7. Adversarial testing.

How Hookline applies them:
- Agents can only **propose** changes. A human clicks Approve (5). The model never holds the GitHub token (4).
- The server checks every proposed path against the allow-list (default deny; deny wins) and size limits, whatever the model says (2, 4). `netlify/`, `.claude/`, `scripts/`, `public/sw.js`, the console files and package files are never writable.
- Repo file contents sent to Claude are wrapped and labelled as data (6).
- Tool inputs are validated against their schema before use (2).
- Proposed content is secret-scanned before commit (3).
