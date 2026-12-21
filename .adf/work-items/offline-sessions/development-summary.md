# Development summary: offline-sessions

Date: 2026-12-21. Status: built and covered by automated tests. No new native code; needs the new `.apk` like the other work items.

## Story_001: Keep a session on the phone when it can't be uploaded

| File | Change | Why |
|---|---|---|
| `src/utils/pendingSessions.ts` (new) | `readPendingSessions(unknown)`: keeps only valid stored sessions. | AF-OFF-001, stored data can be damaged or from an older version. |
| `src/services/pendingSessionService.ts` (new) | `loadPendingSessions` / `savePendingSessions` per user id, AsyncStorage; never throw. | BR-OFF-002, ADR007. |
| `src/services/sessionService.ts` | `newSessionId()` (`uuid.v4()` from `expo`); `saveSession` sends the id and no longer returns the row. | BR-OFF-001. The app already knows the whole session. |
| `src/state/useSessionsStore.ts` | `pendingSessions`; `recordSession` puts the session on the waiting list (memory and phone), then uploads; save status `waiting` replaces `error`; `retrySave` replaced by `uploadPending`. | CAP-OFF-001, NFR-REL-003. |
| `SessionSummaryCard`, `app/(app)/index.tsx` | "Saved on this phone", explanation, the upload error, "Upload now". | Story_001 acceptance criteria. |

## Story_002: Upload waiting sessions later

| File | Change | Why |
|---|---|---|
| `src/services/sessionService.ts` | "Already exists" (23505) counts as saved. Checked once against the real project. | AF-OFF-002. |
| `src/state/useSessionsStore.ts` | `uploadPending()`: one upload at a time, oldest first, stops at the first failure, turns the Meter card into "Session saved" when its session goes up. `loadSessions` uploads first. `removeSession` deletes waiting sessions on the phone only. | CAP-OFF-002, BR-OFF-003, R-011, AF-OFF-004. |
| `app/(app)/_layout.tsx` | Uploads once logged in (app start, login). | CAP-OFF-002. |
| `src/utils/pendingSessions.ts` | `buildHistory(uploaded, waiting)`: one list, newest first, no doubles. | Story_002 acceptance criteria. |
| `SessionList`, `SessionCard`, `app/(app)/history.tsx` | "Waiting to upload" badge; waiting sessions shown with the load error above them. | AF-OFF-005. |

## Tests

- New Jest: `tests/utils/pendingSessions.test.ts`, `tests/services/pendingSessionService.test.ts`, `tests/services/sessionService.test.ts`, `tests/state/offlineSessions.test.ts` (real store and storage, Supabase replaced by a fake that can go offline).
- `tests/state/measuringAlerts.test.ts`: its session fake follows the new service, and Supabase's client is replaced (the store now reads the logged-in user).
- Cypress `meter.cy.ts`: the "Not saved / Try again" test is replaced by three offline tests (Upload now, History badge, restart).

## Known limits

- Nothing uploads while the app stays closed; the next start does it.
- The uploaded history still needs a connection to be viewed (OQ-004).
- On the web the waiting list is in the browser's storage, so it belongs to that browser.
