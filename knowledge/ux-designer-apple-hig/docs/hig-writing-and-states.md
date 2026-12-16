# UX writing and screen states

Sources:
- https://developer.apple.com/design/human-interface-guidelines/writing
- https://developer.apple.com/design/human-interface-guidelines/loading
- https://developer.apple.com/design/human-interface-guidelines/alerts
(read 2026-12-16)

Writing:
- Be clear, direct and friendly. Use the words people use, not internal terms ("Fit", not "score vector").
- Sentence-style capitalisation for most UI text; title-style only where the platform expects it.
- Button labels are verbs that say what happens ("Find rhymes", "Approve and commit"), not "OK".
- Errors say what happened and what to do next, without blame ("Couldn't reach the word service. Try again in a moment.").

States every screen needs:
- **Empty:** what this place is for, plus one action.
- **Loading:** show progress quickly. Prefer showing content as it arrives; skeletons for lists. Don't block the whole UI.
- **Results.**
- **Error:** inline, recoverable, with a retry.
- **Offline:** say what still works.
- **Partial:** e.g. fallback near rhymes.

Alerts:
- Use alerts only for important, actionable information. Keep them short.
- For destructive actions, name the action on the button and give a Cancel option. Approve that commits to `main` gets a confirmation sheet listing the files.
