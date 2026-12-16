---
name: apple-hig-ux
description: "Designing Hookline's flows, navigation, states and copy in the spirit of Apple's Human Interface Guidelines, while staying usable on Android. Use for screen flows, interaction design and UX writing."
user-invocable: false
---
# Apple HIG-style UX (Hookline)

Follow HIG *principles* (clarity, deference to content, depth) without copying Apple's assets.

- **Navigation:** a bottom tab bar with 4 tabs: Find, Count, Notebook, Roulette (single-word labels). The Console is a separate password-gated page reached from About, not a tab. Up to 2 levels of hierarchy. Use sheets for transient tasks (theme picker, word details, export).
- **Layout:** respect safe areas. Put primary actions within thumb reach. Size content for **Dynamic Type**: rem units, no fixed heights on text.
- **States for every screen:** empty (a helpful prompt plus an example word), loading (skeleton rows, no spinner wall), results, error (plain words plus a retry), offline (what still works).
- **Feedback:** immediate visual response on tap, an "Added to line" confirmation, and Undo for destructive actions (deleting a song).
- **Copy:** short, friendly, songwriter vocabulary ("line", "verse", "hook"). Buttons are verbs ("Find rhymes", "Approve and commit 3 files"). No jargon in the main app.
- **Gestures:** every gesture has a visible button too (long-press word swap → also a "Swap" button).
- **Platform parity:** Android users get the same flows. The install prompt differs (doc 02).
- **Deliverable:** `docs/design/<screen>.md` with a text wireframe, states, copy, focus order and acceptance notes.
