# Analysis: offline-sessions

Status: complete. Nice-to-have chosen by the student ("saving sessions offline and syncing later"). Open questions resolved with the recommended option.

## 1. Purpose & Scope

Area code for identifiers: `OFF` (offline).

### 1.1 Purpose

At a festival the mobile network is often overloaded. Today a session that can't be uploaded when measuring stops shows "Not saved" with a "Try again" button. If the user closes the app, the measurement is lost. This work item keeps it on the phone and uploads it later.

### 1.2 In Scope

- A finished session is always kept on the phone first, then uploaded.
- Sessions that couldn't be uploaded are tried again later, automatically and on request.
- The History tab shows them, marked "Waiting to upload".
- Deleting a session that is still waiting.

### 1.3 Out of Scope

- Viewing the uploaded history without a connection (it's loaded from Supabase as today).
- Measuring while logged out.
- Moving waiting sessions to another account.
- Background upload while the app is closed.

### 1.4 Actors

| Actor | Description |
| --- | --- |
| `USER` | Festival visitor, often with a bad connection. |
| Supabase | Stores the uploaded sessions (`measurement_sessions`). |

### 1.5 Constraints

- No change to the Supabase table: it already accepts an `id` from the app (`default gen_random_uuid()` is only a default).
- No new native package (the hand-in build is close).
- Automated tests must not add sessions to the demo account.

## 2. Functional Capabilities

### 2.1 `KeepSessionOnPhone` (CAP-OFF-001)

1. The user stops measuring (10 s or longer).
2. The session is stored on the phone and then uploaded.
3. Uploaded: "Session saved", as today. Not uploaded: "Saved on this phone", with "it will upload when you're online" and an "Upload now" button.

### 2.2 `UploadWaitingSessions` (CAP-OFF-002)

Waiting sessions are uploaded, oldest first:
- when the app starts or the user logs in,
- when the History tab is opened or pulled down,
- after the next measurement,
- when the user presses "Upload now".

Once uploaded, a session moves from "waiting" to the normal history.

### Alternative Flows

```text
AF-OFF-001 — Still offline
The sessions stay waiting; nothing is lost. The Meter card keeps "Saved on this phone".

AF-OFF-002 — Uploaded, but the answer got lost
The next try finds the session already in Supabase and counts it as uploaded. No double session.

AF-OFF-003 — Another user logs in on the same phone
They don't see or upload the first user's waiting sessions. Those upload when the first user logs in again.

AF-OFF-004 — Delete a waiting session
After confirmation (as today), it's removed from the phone; nothing is sent.

AF-OFF-005 — History can't load, but sessions are waiting
The waiting sessions are shown, with the load error above them.
```

### Business Rules

```text
BR-OFF-001
A session gets its id on the phone when measuring stops. The same id is used for every upload attempt,
so a session is never stored twice.

BR-OFF-002
Waiting sessions belong to the user who measured them (stored per user id).

BR-OFF-003
Uploads go oldest first and stop at the first failure (no connection usually means all will fail).

BR-OFF-004
Sessions under 10 seconds are still not kept (unchanged).
```

## 3. Security & Data Protection

- Waiting sessions contain no audio, only the summary (start, duration, average, peak, dose), stored in the app's own storage.
- Row Level Security is unchanged: an upload only works for the logged-in user's own rows.

## 4. Integrations

- INT-OFF-001: Supabase insert into `measurement_sessions` with the app's id; "already exists" (Postgres code 23505) counts as uploaded.
- INT-OFF-002: device key-value storage (AsyncStorage), one key per user.

## 5. Non-Functional Requirements

```text
NFR-REL-003
A session of 10 s or more is never lost because of a missing connection, also when the app is closed and reopened.

NFR-TEST-001 (unchanged), NFR-TEST-002 (Cypress doesn't change the demo account), NFR-COMP-001 (web stays green).
```

## 6. Open Questions & Decisions

| ID | Question | Status | Decision | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | Always save locally first, or only after an upload fails? | RESOLVED | Always first: one path, and nothing is lost if the app is closed during the upload. | Recommended option |
| OQ-002 | How to avoid double sessions? | RESOLVED | Id made on the phone (BR-OFF-001). | Recommended option |
| OQ-003 | Detect "back online" with a network package? | RESOLVED | No: retry at the moments in CAP-OFF-002. A network package needs native code and a new dependency. | Recommended option |
| OQ-004 | Also show the uploaded history offline? | RESOLVED | Out of scope. | Recommended option |
