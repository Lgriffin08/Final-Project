---
name: release-verification
description: "Verifying a Hookline release: real-device install and offline checks, live smoke tests after deploy, acceptance sign-off against the backlog. Use before telling the lead a release is done."
user-invocable: false
---
# Release verification

## Before shipping
- `npm run build` is green (agents generated, tests pass, secret scan clean).
- Every story in the release meets its Given/When/Then criteria in `docs/backlog.md`.
- security-engineer has no open Critical or High findings.

## After the deploy (live URL)
- `/manifest.webmanifest` returns 200 with the right content type. The service worker activates. A second load works offline.
- `/api/words?rel_rhy=heart&md=fsp` returns JSON with cache headers.
- `/api/agents` without a cookie returns 401. Wrong password returns 401. 6 fast logins return 429 (rate limit active on the Free plan).
- No secrets in page source or JS bundles.

## Real devices (checklist for the lead)
- iPhone (iOS 26, Safari): Share → Add to Home Screen, icon and name correct, opens standalone, works in airplane mode, update banner appears after a redeploy.
- Android (Chrome): install prompt or button, app appears in the launcher, works offline.
- VoiceOver and TalkBack quick pass on the Rhymes tab.

## Report
Pass or fail per item, links to the deploy and commit, and anything blocked on the lead.
