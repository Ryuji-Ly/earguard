# Test results: offline-sessions

Date: 2026-12-21. All automated checks pass.

| Check | Result |
|---|---|
| Typecheck | Pass |
| Jest (`npm test`) | 106/106 pass (72 before) |
| Cypress | 30/30 pass (1 replaced, 3 new), in two parallel groups |
| Web build, Android JavaScript bundle | Pass |
| Real Supabase: inserting the same id twice | 409 with code 23505; the test row was deleted again (2026-12-21) |
| Screens (web, phone size) | "Saved on this phone" card with "Upload now"; "Waiting to upload" badge in History |

## What the tests prove

| Acceptance criterion | Test |
|---|---|
| Online: uploaded, nothing waits | `tests/state/offlineSessions.test.ts` |
| Offline: kept on the phone, card "Saved on this phone" | same, `cypress/e2e/meter.cy.ts` |
| Survives closing the app; uploaded at the next start | same (both) |
| "Upload now" turns the card into "Session saved"; every attempt has the same id | same (both) |
| Oldest first, stop at the first failure | `tests/state/offlineSessions.test.ts` |
| Lost answer: no second session | same, `tests/services/sessionService.test.ts` |
| Two uploads at once send each session once | `tests/state/offlineSessions.test.ts` |
| Another user doesn't see or upload them | same, `tests/services/pendingSessionService.test.ts` |
| History tab uploads first; offline it still shows waiting sessions with a badge | `tests/state/offlineSessions.test.ts`, `cypress/e2e/meter.cy.ts` |
| Delete a waiting session without a connection | `tests/state/offlineSessions.test.ts` |
| Damaged stored data | `tests/utils/pendingSessions.test.ts`, `tests/services/pendingSessionService.test.ts` |

To check the tests themselves, 14 mistakes were put in the code one by one (no id sent, duplicates treated as failures, one list for all users, newest uploaded first, a new id per attempt, the list not stored, parallel uploads, and so on). Every one made the tests fail.

## Not proven

| # | Check | Result |
|---|---|---|
| 1 | On the phone in airplane mode: stop a measurement, restart the app online | Needs the new build |
