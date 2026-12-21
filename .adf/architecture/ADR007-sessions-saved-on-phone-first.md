# ADR007: Sessions saved on the phone first, then uploaded

Status: Accepted (2026-12-21, recommended option)

## Context

`offline-sessions` must keep a finished session when there's no connection (NFR-REL-003). An upload can also fail after Supabase stored the row (the answer is lost), so a retry must not create a second row.

## Decision

- **Waiting list on the phone:** every finished session (10 s or more) goes into a list in AsyncStorage first, under a key per user (`earguard.pending-sessions.<user id>`). Only `src/services/pendingSessionService.ts` knows the key. It never throws; damaged data is read as an empty list.
- **Upload:** the sessions store uploads the list oldest first and removes each session from it once Supabase has it. It stops at the first failure. Uploads start at app start / login, on the History tab, after a measurement and on "Upload now".
- **Id from the phone:** the id is made when measuring stops, with `uuid.v4()` from the `expo` package (already installed: native on Android, `crypto.randomUUID` on the web). The insert sends this id. If Postgres answers "already exists" (23505), the session was uploaded before and counts as done.
- **Pure parts in `src/utils/`:** reading stored data safely, and merging uploaded and waiting sessions for the History tab.

## Alternatives considered

- **Save locally only when the upload fails:** a session is lost if the app is closed during a slow upload.
- **Upsert with "ignore duplicates":** same result, but the "returned row" is then empty for a duplicate, which makes the code harder to follow.
- **Network package to upload as soon as the phone is online:** new native dependency and rebuild; the retry moments cover the festival case (the user opens the app again).
- **Offline database (SQLite) with full sync:** far more than needed for a list of a few summaries.

## Consequences

- No database change, no new dependency.
- A session uploaded from the phone keeps the same id everywhere, which also makes tests simple.
- While the app stays closed nothing uploads; the next start does it.
