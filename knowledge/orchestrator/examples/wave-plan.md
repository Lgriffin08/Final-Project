# Example: wave plan for "Release 1"

Rule: every task whose inputs are ready starts in the same message.

| Wave | Tasks (parallel) | Inputs | Output |
| --- | --- | --- | --- |
| 1 | Wren flows · Ada api.md · Sol scaffold · Lex words proxy + Fit | docs/01-05, backlog | docs/design/, docs/api.md, configs, words.mts |
| 2 | Sable tokens/CSS · Ivy console functions | Wren flows; Ada api.md | public/styles/, netlify/functions/* |
| 3 | Jun screens/manifest/sw · Ivy console UI | Sable tokens, Lex lib | public/** |
| 4 | Rook review | all code | findings; fixes routed to owners |
| 5 | Pia tests + sign-off · Sol build check | fixed code | tests/**, green `npm run build` |

Why this is good:
- Wave 1 has four independent tasks, so they start together.
- Nothing in a wave depends on another task in the same wave.
- Security review comes after code exists and before QA sign-off, matching the gate order.
