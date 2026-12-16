# Agent Console

Owner: Wren. Built by Ivy (`public/console.html`, `public/src/console/**`).
Stories: B1 to B7. Source: [doc 04](../04-agent-console-and-security.md)
§7. Shared rules are in [flows.md](flows.md).

**Who it's for:** the project lead, on a phone or laptop, deciding whether
to let an agent's change go live. **The design goal:** the lead always knows
what will change, whether anything has changed yet, and what to do next.
Every error says **whether anything was committed.**

## 1. State map

```
                     ┌──────────────┐
  page load ───────▶ │ Checking     │── 200 ──────────────────────────┐
                     └──────┬───────┘                                 │
                       401  │                                         ▼
                     ┌──────▼───────┐  Unlock   ┌────────────┐   ┌──────────┐
           ┌───────▶ │ Locked       │ ────────▶ │ Unlocking  │──▶│ Agents   │
           │         └──────────────┘           └─────┬──────┘   └────┬─────┘
           │           ▲   ▲   ▲            401 │ 429 │               │ Chat with X
           │           │   │   └── Login error ◀┘     │               ▼
           │           │   └────── Rate-limited ◀─────┘          ┌──────────┐
  Log out ─┤           │                                         │ Chat     │◀─────────┐
           │  any 401 ─┘ ("Your session ended")                  └────┬─────┘          │
           │                                                          │ Ask for a      │
           │                                                          ▼ code change    │
           │                                                     ┌──────────┐          │
           │                                                     │ Job      │─ failed, │
           │                                                     │ running  │  timeout,│
           │                                                     └────┬─────┘  no change
           │                                                          │ proposal ready │
           │                                                          ▼                │
           │                                                     ┌──────────┐  Reject  │
           │                                                     │ Review   │──────────┤
           │                                                     │ changes  │          │
           │                                                     └────┬─────┘          │
           │                                       Approve + confirm  ▼                │
           │                                                     ┌──────────┐ 409/403/ │
           │                                                     │Approving │ 429/502 ─┘
           │                                                     └────┬─────┘ (stays on
           │                                                          ▼        Review with
           │                                                     ┌──────────┐  a message)
           └──────────────────────────────────────────────────── │Deploying │
                                                                 └──────────┘
```

Every state in this file has an ID (`C-…`) used in the acceptance notes.

## 2. Page frame

```
┌──────────────────────────────────────────────┐
│ ‹ Back to Hookline   Agent Console   Log out │  Log out only when unlocked
├──────────────────────────────────────────────┤
│ (state content)                              │
│                                              │
├──────────────────────────────────────────────┤
│ (composer or action bar, when present)       │  sticky bottom, safe-area aware
└──────────────────────────────────────────────┘
```

- No tab bar. The page's `<h1>` changes with the state: `Agent Console`
  (locked, list), the agent's name (chat), `Review changes`, `Deploying`.
  Focus moves to the `<h1>` whenever the view changes.
- Internal views use hash routes so Back works: `#/` (list),
  `#/chat/<agent>`, `#/review/<proposalId>`. The locked state has no route.
- The console never works offline and is never cached (network only). The
  update banner ([system.md](system.md) §2) does show here.
- **Safety rule for rendering:** agent replies, proposal summaries, file
  paths and diffs are untrusted text. Render them with `textContent` (or a
  minimal Markdown renderer that outputs only paragraphs, lists, emphasis,
  inline code and code blocks, and escapes everything else). No raw HTML.
  Links in agent text are shown as plain text, not clickable.

---

## 3. Checking session (C-CHECK)

On page load, `GET /api/agents`. Show the frame with 3 skeleton agent cards
(`aria-busy="true"`). 200 → Agent list. 401 → Locked. Network failure →
C-OFFLINE.

## 4. Locked (C-LOCKED)

```
┌──────────────────────────────────────────────┐
│ ‹ Back to Hookline   Agent Console           │
├──────────────────────────────────────────────┤
│ Agent Console                                │  h1
│ For the Hookline project lead. Chat with the │
│ team and approve their changes.              │
│                                              │
│ Console password                             │  <label>
│ ┌────────────────────────────────┐ [ Show ]  │  type=password, autocomplete=current-password
│ └────────────────────────────────┘           │
│ (inline message area)                        │  aria-describedby target
│                                              │
│ [            Unlock             ]            │  primary, type=submit
└──────────────────────────────────────────────┘
```

- A real `<form>` (`method="post"`, submitted with `fetch`), so Enter
  submits and password managers work. Add a visually hidden username field
  (`autocomplete="username"`, value `hookline-console`, `readonly`) so
  managers can save the entry.
- `Show` toggles the field type. It's a button with `aria-pressed`, name
  `Show password`.
- Focus goes to the password field when this state appears.
- Banners that can sit above the form (`role="status"`):
  - after logout (C-LOGGEDOUT): `You're logged out.`
  - after a 401 elsewhere (C-EXPIRED): `Your session ended. Unlock again to
    continue.` Chat history for the current tab is kept in
    `sessionStorage`, so the lead returns to the same chat after unlocking.

### C-UNLOCKING

On submit: the button text changes to `Unlocking…` with `aria-disabled="true"`
(a second submit is ignored), and the field is `readonly`.

### C-LOGIN-ERROR (401)

- Inline message under the field: `That password didn't work. Try again.`
  (icon + text, linked with `aria-describedby`, field `aria-invalid="true"`).
- The field is cleared and focused. Generic copy only. Never say whether
  the console is set up or how many tries are left.

### C-LOGIN-LIMITED (429: rate limit or lockout)

- Inline message: `Too many tries. Wait 15 minutes, then try again.` If the
  response has a `Retry-After` header, use it: `Wait 3 minutes, then try
  again.` (round up to whole minutes; under a minute: `Wait a minute`).
- The `Unlock` button stays enabled. Another try just shows the same
  message. No countdown (it would need a live region that ticks).

### C-OFFLINE

`The console needs a connection.` / `Check your connection, then try
again.` + `Try again`. The password form is hidden while offline. Going
online again doesn't auto-retry. The lead taps `Try again`.

### C-SERVER-ERROR (5xx on login or check)

`Something went wrong on our side. Try again in a minute.` + `Try again`.

## 5. Agent list (C-LIST)

```
┌──────────────────────────────────────────────┐
│ ‹ Back to Hookline   Agent Console   Log out │
├──────────────────────────────────────────────┤
│ Agent Console                                │  h1
│ 16 agents                                    │
│ Filter agents                                │  <label>, type=search
│ ┌──────────────────────────────────────────┐ │
│ └──────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────┐ │
│ │ orchestrator                [ Opus 5.5 ] │ │  h2 = name; model badge
│ │ Runs the team: plans, starts experts…    │ │  description (2 lines, then "More")
│ │ "Calm, organised, sees the whole board." │ │  personality blurb
│ │                    Chat in progress ·    │ │  only if sessionStorage has history
│ │ [ Chat with orchestrator ]               │ │
│ └──────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────┐ │
│ │ ux-designer-apple-hig       [ Opus 5.5 ] │ │
│ │ …                                        │ │
└──────────────────────────────────────────────┘
```

- Data: `public/agents.json` fields `name`, `model`, `description`,
  `personality` (B2). Shown in file order.
- **Model badge:** a friendly label from the model ID or alias
  (`claude-opus-5-5` or `opus` → `Opus 5.5`, `sonnet` → `Sonnet 5.5`,
  `haiku` → `Haiku 5.5`). Its accessible name is `Model: Opus 5.5
  (claude-opus-5-5)`.
- **Description** is clamped to 2 lines with a `More` button
  (`aria-expanded`) that shows the rest. **Personality** is shown in full
  (it's one paragraph).
- **Filter** matches name, description and personality as you type. The
  count line updates (`3 of 16 agents`) and is a polite live region.
- Cards are `<article>` elements in a list. Only `Chat with <name>` is
  interactive (plus `More`), so the tab order stays short.

| State | What shows |
| --- | --- |
| C-LIST-LOADING | 3 skeleton cards (`aria-busy="true"`) |
| C-LIST | Cards as above |
| C-LIST-EMPTY | `No agents found.` / `The build didn't list any agents. Check that scripts/build-agents.mjs ran.` |
| C-LIST-NOMATCH | `No agents match “xyz”.` + `Clear filter` |
| C-LIST-ERROR | `Couldn't load the agents.` + `Try again` |

## 6. Chat (C-CHAT)

```
┌──────────────────────────────────────────────┐
│ ‹ Agents     ux-designer-apple-hig    ⋯ More │  h1 = agent name; More: Clear chat
│              Opus 5.5                        │
├──────────────────────────────────────────────┤
│                                              │
│                  ┌─────────────────────────┐ │
│                  │ Can you tighten the     │ │  user message (right)
│                  │ empty-state copy?       │ │
│                  └─────────────────────────┘ │
│ ┌─────────────────────────┐                  │
│ │ Sure. For Find I'd use  │                  │  agent message (left)
│ │ "Find a rhyme that…"▍   │                  │  streaming caret while streaming
│ └─────────────────────────┘                  │
│                                              │
├──────────────────────────────────────────────┤
│ [ Ask for a code change ]                    │  secondary
│ Message ux-designer-apple-hig                │  visible label
│ ┌──────────────────────────────────┐ [Send ] │  textarea, auto-grow to 6 lines
│ └──────────────────────────────────┘         │
└──────────────────────────────────────────────┘
```

- **Transcript:** an ordered list of messages. Each message has a visually
  hidden prefix, `You said:` or `ux-designer-apple-hig said:`, so screen
  readers know who spoke.
- **Composer:** Enter sends, Shift+Enter adds a new line. On touch devices,
  Enter adds a new line and only `Send` sends. The text is kept if a send
  fails.
- **Length:** 8 KB per message (B3). From 7,000 characters, show a counter
  `7,200 / 8,000`. Over the limit: the inline message `This message is too
  long. Shorten it to 8,000 characters.`, and Send does nothing but focus
  the message. (Ivy: count bytes the same way the server does.)
- **History:** kept in `sessionStorage` per agent. Only the last 20 turns
  are sent (B3). When the transcript has more, show a note at the top:
  `Only the last 20 messages are sent to ux-designer-apple-hig.`
- **Clear chat** (in `More`): clears this agent's history at once, with an
  inline `Undo` (no timeout, same rule as toasts).
- **Live region:** one polite region, separate from the transcript. It
  announces **only when a reply finishes**: `ux-designer-apple-hig replied:`
  followed by the reply text. Never per token (B3). While streaming, the
  agent message has `aria-busy="true"`.

### Chat states

| ID | Trigger | What shows | Announced |
| --- | --- | --- | --- |
| C-CHAT-EMPTY | No history | `Start a conversation with ux-designer-apple-hig.` + its personality line. Two suggestion buttons that fill the composer (they don't send): `What are you working on?`, `What would you change first?` | none |
| C-CHAT-THINKING | Sent; no token yet | The user message appears. An agent message shows `Thinking…` (animated dots, static under reduced motion). `Send` becomes `Stop` | none |
| C-CHAT-STREAMING | Tokens arriving | Text grows in the agent message, with a caret. The transcript follows the bottom unless the lead has scrolled up; then a `Jump to latest` button shows. `Stop` stays | none |
| C-CHAT-DONE | Stream ends, `stop_reason: end_turn` | The full message. `Send` returns | `<agent> replied: <text>` |
| C-CHAT-STOPPED | Lead tapped `Stop` | The partial text with the note `You stopped this reply.` | `Reply stopped.` |
| C-CHAT-REFUSAL | `stop_reason: refusal` | The agent message shows `ux-designer-apple-hig can't help with that request. Try asking another way.` | the same text |
| C-CHAT-MAXTOKENS | `stop_reason: max_tokens` | The text so far, the note `This reply hit its length limit.`, and the button `Continue` | `Reply cut off. Continue is available.` |
| C-CHAT-INTERRUPTED | Stream cut (network or the 60 s limit) | The text so far, the note `The reply was interrupted.`, and the button `Continue` (resends, per doc 04 §6) | `Reply interrupted.` |
| C-CHAT-LIMITED | 429 (20/min) | Inline message above the composer: `You're sending messages quickly. Wait a minute, then try again.` The text stays in the composer | the same text |
| C-CHAT-CAP | Daily Claude call cap reached | Inline message: `Today's chat limit is used up. It resets tomorrow.` (exact reset time: Q4). `Send` and `Ask for a code change` are disabled with that message as their description | the same text |
| C-CHAT-ERROR | 5xx or unknown error | The failed user message gets the note `Not sent.` and a `Retry` button. The text is also kept in the composer | `Message not sent.` |
| C-CHAT-OFFLINE | Offline | Composer note: `You're offline. Chat needs a connection.` `Send` shows the same note when pressed. History stays visible | `You're offline.` |
| C-EXPIRED | 401 | Go to Locked with `Your session ended…` (history kept) | (focus to the password field) |

## 7. Ask for a code change (sheet)

Opened from `Ask for a code change` in the chat.

```
┌──────────────────────────────────────────────┐
│               ───                     Close  │
│ Ask ux-designer-apple-hig for a code change  │  h2
│ Describe the change                          │  <label>
│ ┌──────────────────────────────────────────┐ │
│ │ Make the empty state on Find use the     │ │  prefilled with the lead's last
│ │ copy we just agreed.                     │ │  chat message (editable)
│ └──────────────────────────────────────────┘ │
│ The agent reads the code and proposes        │
│ changes. Nothing is committed until you      │
│ review and approve it.                       │
│ Agents can only change app pages, styles,    │
│ docs and tests.                              │
│                                              │
│ [ Cancel ]          [ Start code change ]    │
└──────────────────────────────────────────────┘
```

- The client creates a UUID, sends `POST /api/jobs` (B4), and expects 202.
  The job ID is kept in `sessionStorage`, so polling resumes after a
  reload.
- Empty description: the inline message `Describe the change first.`

## 8. Job running (C-JOB)

Shown as a **card inside the chat transcript** so the conversation stays in
context. The composer stays usable for normal chat while the job runs.

```
│ ┌──────────────────────────────────────────┐ │
│ │ Code change in progress                  │ │  h2 inside the card
│ │ “Make the empty state on Find use …”     │ │
│ │ Running · 2 min 10 s                     │ │  elapsed, updates every 10 s
│ │                                          │ │
│ │ ✓ Read public/src/app.js                 │ │  progress log (from job status)
│ │ ✓ Listed public/styles                   │ │
│ │ ● Drafting the proposal…                 │ │
│ │                                          │ │
│ │ [ Cancel ]                               │ │
│ └──────────────────────────────────────────┘ │
```

- Poll `GET /api/jobs/:id` every 2.5 s while the page is visible, and every
  10 s while hidden. Stop on a final status.
- **Log lines** come from the job's `log` and are rendered as text. Status
  icons differ in shape (✓ done, ● current, ✕ failed), not just colour.
- **Announcements (polite):** only `Code change started.`, `Proposal ready
  to review.`, and the failure messages. Not every log line.
- **Cancel** (open question Q3): if Ada and Ivy add a cancel endpoint,
  `Cancel` opens a confirm: `Stop this code change? The agent stops after
  its current step. Nothing is committed.` [`Keep running`] [`Stop code
  change`]. If there's no endpoint, rename the button `Stop watching` with
  the copy `The agent may still finish. You can find the proposal later in
  this chat.`

| ID | Status | Card shows | Actions |
| --- | --- | --- | --- |
| C-JOB-STARTING | 202 received; the status read returns not-found or `queued` | `Starting…` | `Cancel` |
| C-JOB-RUNNING | `running` | Elapsed time, log | `Cancel` |
| C-JOB-READY | Proposal stored, `pending` | `Proposal ready: 3 files changed.` + the summary's first line | `Review changes` (primary) |
| C-JOB-NOCHANGE | Finished with no proposal | `ux-designer-apple-hig finished without proposing changes.` + its final note | `Ask again` |
| C-JOB-DENIED | Rejected at proposal time by the allow-list or size caps (B5) | `The proposal touched files agents can't change, so it wasn't saved: netlify/functions/words.mts. Nothing was committed.` (or `The proposal was too large: over 10 files or 100 KB.`) | `Ask again` |
| C-JOB-TIMEOUT | `timeout` (about 13 min, or 15 rounds) | `This took too long and stopped. Nothing was committed.` + partial notes | `Try a smaller change` (reopens the sheet with the text) |
| C-JOB-FAILED | `error` | `The code change stopped with an error. Nothing was committed.` | `Try again` |
| C-JOB-BUSY | 409 or 429: a job is already running in this session | Sheet inline message: `A code change is already running. Wait for it to finish.` | Sheet stays open |
| C-JOB-LIMITED | 429: 5 per hour | Sheet inline message: `You've started 5 code changes this hour. Try again later.` | Sheet stays open |
| C-JOB-CANCELLED | After a confirmed cancel | `Code change stopped. Nothing was committed.` | `Ask again` |

## 9. Review changes (C-REVIEW)

Route `#/review/<proposalId>`. A full screen, because the diff needs the
width.

```
┌──────────────────────────────────────────────┐
│ ‹ Chat               Review changes          │  h1
├──────────────────────────────────────────────┤
│ From ux-designer-apple-hig                   │
│ Summary                                      │  h2
│ Rewrites the Find empty state copy and adds  │  plain text
│ the example chips.                           │
│ Based on main at 3f2a9c1 · 4 min ago ·       │
│ expires in 23 h                              │
│                                              │
│ Files (3)                                    │  h2
│ ┌──────────────────────────────────────────┐ │
│ │ ✎ Changed  public/src/app.js     +12 −3  │ │  each row links to its diff
│ │ ✚ New      public/src/lib/x.js   +40     │ │  "New" highlighted (icon + word)
│ │ ✎ Changed  docs/design/find.md   +2 −2   │ │
│ └──────────────────────────────────────────┘ │
│                                              │
│ Changes                         [ Wrap lines]│  h2; toggle (aria-pressed)
│ ── public/src/app.js ─────────── ✎ Changed ──│  h3 per file
│  41  41    const empty = el('p');            │
│  42     −  empty.textContent = 'Type a word';│  "−" prefix + removed styling
│      42 +  empty.textContent = 'Find a rhyme │  "+" prefix + added styling
│ …                                            │
│ ── public/src/lib/x.js ─────────── ✚ New ────│
│ …                                            │
├──────────────────────────────────────────────┤
│ [ Reject ]      [ Approve and commit 3 files]│  sticky action bar
└──────────────────────────────────────────────┘
```

- **Summary, paths and diff are untrusted text** (§2 rule).
- **File actions** show an icon and a word: `Changed`, `New`, `Deleted`.
  New and deleted files get a highlighted row (B5, doc 04 §5.6). A file
  that fails the allow-list check in the browser (Ivy can run the same
  pattern list for display only; the server is still the authority) shows
  `✕ Not allowed` and blocks Approve (C-REVIEW-DENIED).
- **Diff:** unified format, the **full diff** for every file, expanded by
  default. Each line shows old and new line numbers and a visible `+` or
  `−` prefix, so meaning never depends on colour. Light syntax
  highlighting (Ivy) with 4.5:1 contrast on the added and removed
  backgrounds. Each file's code block scrolls horizontally on its own
  (`tabindex="0"`, `role="region"`, `aria-label="Diff for
  public/src/app.js"`), or wraps when `Wrap lines` is on. Each file
  section can be collapsed with a button (`aria-expanded`), but starts
  expanded.
- **Screen readers:** each diff line has hidden text for its type: `added`,
  `removed`, or `unchanged`.
- **Nonce:** the per-proposal nonce comes with the proposal data and is
  sent with Approve. The lead never types it.
- The sticky action bar never covers focused diff lines (bottom padding
  equals its height).

### Review states

| ID | What shows |
| --- | --- |
| C-REVIEW-LOADING | Skeleton summary and 3 file rows |
| C-REVIEW | As above |
| C-REVIEW-DENIED | A notice at the top: `This proposal includes files agents can't change, so it can't be approved.` The `Approve` button isn't shown. Only `Reject` |
| C-REVIEW-EXPIRED | Older than 24 h: `This proposal is more than 24 hours old, so it can't be approved. Nothing was committed.` Buttons: `Ask again` (back to chat with the sheet), `Reject` |
| C-REVIEW-DONE | Already approved or rejected (opened again later): `Already approved. Commit 3f2a9c1.` or `Already rejected. Nothing was committed.` No action bar |
| C-REVIEW-NOTFOUND | `This proposal isn't available. It may have expired.` + `Back to chat` |
| C-REVIEW-ERROR | `Couldn't load the proposal.` + `Try again` |

### Reject

- `Reject` opens a confirm dialog: title `Reject this proposal?`, body
  `Nothing will be committed. You can ask for a new one any time.` Buttons:
  `Keep reviewing` (initial focus), `Reject proposal`.
- **C-REJECTED:** back to the chat. The job card now says `Rejected.
  Nothing was committed.` Toast: `Proposal rejected`.

### Approve (C-CONFIRM)

`Approve and commit 3 files` (the count is always exact, singular `1 file`)
opens the confirm dialog (3.3.4):

```
┌──────────────────────────────────────────────┐
│ Commit 3 files to main?                      │  alertdialog title
│ This commits straight to main. Netlify then  │
│ deploys it to the live site, usually within  │
│ a few minutes. You can roll back in Netlify  │
│ if something looks wrong.                    │
│   public/src/app.js                          │
│   public/src/lib/x.js (new)                  │
│   docs/design/find.md                        │
│                                              │
│ [ Cancel ]       [ Approve and commit 3 files│
└──────────────────────────────────────────────┘
```

- `Cancel` has initial focus. Escape cancels.

### C-APPROVING

- After the confirm: the dialog's approve button changes to `Committing…`
  (`aria-disabled="true"`), and a status line reads `Committing 3 files to
  main…` (`role="status"`). Escape and Cancel are disabled while the request
  runs (it normally takes under 5 s; stop waiting after 60 s and show
  C-APPROVE-ERROR).
- On success → Deploying. On failure → close the dialog and show the
  message on the Review screen. **Every failure message says that nothing
  was committed** and keeps the proposal on screen.

| ID | Response | Message on the Review screen | Actions |
| --- | --- | --- | --- |
| C-CONFLICT | 409 | `main has changed since this proposal was made. Nothing was committed, so newer work is safe.` | `Ask for a fresh proposal` (opens the sheet with the original request), `Back to chat` |
| C-APPROVE-FORBIDDEN | 403 (missing or wrong `Origin`, or a bad nonce) | `This approval couldn't be verified. Nothing was committed. Reload the console and try again.` | `Reload` |
| C-APPROVE-LIMITED | 429 (10 per hour) | `You've approved 10 changes this hour. Nothing was committed. The proposal stays here, so try again later.` | `Back to chat` |
| C-APPROVE-EXPIRED | Refused as older than 24 h | Same as C-REVIEW-EXPIRED | |
| C-APPROVE-DENIED | Refused at approve time by the allow-list | `The server refused files agents can't change. Nothing was committed.` | `Back to chat` |
| C-APPROVE-ERROR | 5xx, GitHub failure, or timeout | `GitHub didn't accept the commit. Nothing was committed. Try again in a minute.` | `Try again` (repeats the approve, with the confirm step again) |
| C-EXPIRED | 401 | Go to Locked with `Your session ended…` | |

## 10. Deploying (C-DEPLOYING)

```
┌──────────────────────────────────────────────┐
│ ‹ Chat               Deploying               │  h1
├──────────────────────────────────────────────┤
│ ✓ Committed to main                          │
│ 3 files in commit 3f2a9c1.                   │
│ [ View commit on GitHub ↗ ]                  │  external link, new tab
│                                              │
│ Netlify is building the new version now.     │
│ This usually takes a few minutes.            │
│ When “New version, tap to refresh” appears,  │
│ tap it to load the change.                   │
│                                              │
│ If it looks wrong, roll back with “Publish   │
│ deploy” on an earlier deploy in Netlify.     │
│                                              │
│ [ Back to chat ]                             │
└──────────────────────────────────────────────┘
```

- The commit link goes to the commit URL from the approve response (opens
  in a new tab, `rel="noopener noreferrer"`, accessible name `View commit
  3f2a9c1 on GitHub, opens in a new tab`).
- The page doesn't poll Netlify (the browser never calls third parties).
  The update banner is the "ready" signal.
- Announced politely when it appears: `Committed. Deploying now.` (focus
  also moves to the `<h1>`.)
- The chat's job card becomes `Approved. Commit 3f2a9c1. Deploying.`

## 11. Log out (C-LOGGEDOUT)

`Log out` in the header: `POST /api/auth/logout`, then clear every
console `sessionStorage` entry (chat history and job IDs), then show Locked
with `You're logged out.` No confirm. If the request fails, clear local
data anyway and show the same state (the cookie expires within 8 h
regardless).

## 12. Rate limits at a glance

| Where | Limit (doc 03) | State | Copy (first sentence) |
| --- | --- | --- | --- |
| Login | 5/min/IP; 10 failures → 15 min lockout | C-LOGIN-LIMITED | `Too many tries.` |
| Chat | 20/min | C-CHAT-LIMITED | `You're sending messages quickly.` |
| Chat and jobs | Daily Claude call cap | C-CHAT-CAP | `Today's chat limit is used up.` |
| Jobs | 1 running per session; 5/hour | C-JOB-BUSY, C-JOB-LIMITED | `A code change is already running.` / `You've started 5 code changes this hour.` |
| Approve | 10/hour | C-APPROVE-LIMITED | `You've approved 10 changes this hour.` |

## 13. Focus order

- **Locked:** `<h1>` → `Back to Hookline` → status banner (if any) →
  `Console password` → `Show password` → `Unlock`. Focus starts in the
  password field.
- **List:** `<h1>` → `Back to Hookline` → `Log out` → `Filter agents` →
  per card: `More` (if clamped), `Chat with <name>`.
- **Chat:** `<h1>` → `Back to agents` → `More` → transcript messages (each
  focusable only if it has actions such as `Continue`, `Retry`, `Review
  changes`) → `Jump to latest` (if shown) → `Ask for a code change` →
  message field → `Send`/`Stop`.
- **Review:** `<h1>` → `Back to chat` → summary → file rows (links to their
  diffs) → `Wrap lines` → per file: collapse button, diff region → `Reject`
  → `Approve and commit N files`.
- **Deploying:** `<h1>` → `View commit on GitHub` → `Back to chat`.

## 14. Acceptance notes

All with `/api` stubbed (`page.route`). No real Claude, GitHub or Datamuse.

| ID | Check |
| --- | --- |
| CON-01 | With `GET /api/agents` → 401, the page shows the `Console password` field focused and an `Unlock` button. |
| CON-02 | Wrong password (stub 401): `That password didn't work. Try again.` shows, linked to the field with `aria-describedby`; the field has `aria-invalid="true"` and is empty. |
| CON-03 | Stub 429 with `Retry-After: 900`: `Too many tries. Wait 15 minutes, then try again.` shows. |
| CON-04 | Right password (stub 200), then the list: one card per entry in the stubbed `agents.json`, each with its name as a heading, a model badge (`Opus 5.5` for `claude-opus-5-5`), the personality text and a `Chat with <name>` button. No system prompt text appears anywhere in the DOM. |
| CON-05 | Chat: stub a streamed reply in 5 chunks. The polite live region is empty until the stream ends, then contains `replied:` and the full text (announced once, not per chunk). |
| CON-06 | Stub `stop_reason: refusal`: the polite refusal copy shows. Stub `max_tokens`: a `Continue` button shows. |
| CON-07 | Stub chat 429: the rate-limit copy shows and the composer still holds the typed message. |
| CON-08 | `Ask for a code change` → `Start code change` sends `POST /api/jobs` with a UUID-format ID; the job card shows `Starting…` then the stubbed log lines, and polling stops at a final status. |
| CON-09 | Stub a job that ends `timeout`, and one that ends `error`: each card says `Nothing was committed.` |
| CON-10 | Proposal ready → `Review changes` shows the summary, the file list with `Changed`/`New`/`Deleted` words, and a full diff whose lines have visible `+`/`−` prefixes. A new file's row is highlighted with the `New` label. |
| CON-11 | A proposal whose file list includes `netlify/functions/x.mts` shows the not-allowed notice and **no** Approve button. |
| CON-12 | The Approve button's name is exactly `Approve and commit 3 files` for 3 files and `Approve and commit 1 file` for 1. Clicking it opens an `alertdialog` with `Cancel` focused; nothing is sent until the dialog's approve button is pressed. |
| CON-13 | Confirmed approve: the request is `POST`, `Content-Type: application/json`, and includes the proposal nonce. During the request, `Committing 3 files to main…` shows. |
| CON-14 | Stub approve 200 with a commit SHA: the `Deploying` screen shows `Committed to main` and a link to the commit that opens in a new tab. |
| CON-15 | Stub approve 409: `main has changed since this proposal was made. Nothing was committed…` shows with `Ask for a fresh proposal`. Stub 403, 429 and 502: each message contains `Nothing was committed.` |
| CON-16 | `Reject` → confirm → `Reject proposal`: the reject endpoint is called, no approve call is made, and the card shows `Rejected. Nothing was committed.` |
| CON-17 | A 401 from any console call returns to Locked with `Your session ended. Unlock again to continue.`; after unlocking, the same chat history is back. |
| CON-18 | `Log out` calls the logout endpoint, clears console `sessionStorage`, and shows `You're logged out.` |
| CON-19 | Agent replies and summaries containing `<img src=x onerror=alert(1)>` render as visible text; no element is created. |
| CON-20 | Keyboard only: the whole path locked → list → chat → code change → review → confirm → deploying works without a mouse, and Escape closes the sheet and dialogs with focus returning to their triggers. |
| CON-21 | axe finds 0 violations in Locked, Login error, List, Chat (after a reply), Review, the confirm dialog, and Deploying. |
| CON-22 | At 320 px wide: diff code blocks scroll horizontally on their own; the page itself doesn't scroll sideways; the action bar buttons stack if needed and keep their full names. |
