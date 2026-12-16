# Flow: review and approve a proposal (console) — example

1. **Proposal ready.** The chat shows a card: "Ivy proposed changes to 2 files" [Review].
2. **Review sheet** (full height). File list with +/− counts. Tapping a file shows its diff. The footer has [Reject] [Approve and commit].
3. **Confirm.** An alert: "Commit 2 files to main? This deploys the live site." [Cancel] [Commit]. The destructive action is named; Cancel is the default.
4. **Committing.** The button shows a spinner and "Committing…"; other actions are disabled; Back is blocked with a prompt.
5. **Done.** "Committed abc1234 to main. Netlify is deploying." [View commit] [Done]. Stays until dismissed (no timer).
6. **Conflict (main moved).** "main changed since this proposal. Ask the agent to redo it." [Ask again] [Close]. Nothing is committed.
7. **Blocked path.** The proposal card shows "1 file can't be changed from the console (netlify/…)." Approve is disabled, with the reason in text.

Why it's good: every irreversible step is confirmed with a named action, every failure says what to do next, and nothing auto-dismisses.
