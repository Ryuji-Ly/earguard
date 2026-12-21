# Stories: offline-sessions

Delivery context: nice-to-have of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 8, [ADR007](../../architecture/ADR007-sessions-saved-on-phone-first.md).

## Epic: Never lose a measurement

**Purpose:** a measurement is kept, also without a connection at the festival, and reaches the account later.

---

### Story_001: Keep a session on the phone when it can't be uploaded

- **Layer tags:** Utils, Service (Supabase, device storage), State, Front-End
- **Dependencies:** none

As a festival visitor without a good connection,
I want my measurement kept on my phone,
so that it isn't lost when the upload fails.

**Acceptance criteria**
- Given a session of 10 s or more and a connection, when I stop, then it's uploaded and the card says "Session saved" (unchanged).
- Given no connection, when I stop, then the card says "Saved on this phone", explains it will upload later, and offers "Upload now".
- Given a waiting session, when I close and reopen the app, then it's still there.
- Given another user logs in on the phone, then they don't see the first user's waiting sessions.
- Given a session under 10 s, then it's not kept (unchanged).

**Test scenarios:** Jest (stored-data rule, waiting-list service, store with Supabase replaced), Cypress (offline stop with the request failed by the test).
**Traceability:** CAP-OFF-001, BR-OFF-001/002/004, AF-OFF-001/003, INT-OFF-002, NFR-REL-003.
**Regression suite:** yes, automated.

---

### Story_002: Upload waiting sessions later

- **Layer tags:** Service (Supabase), State, Front-End
- **Dependencies:** Story_001

As a festival visitor,
I want waiting sessions to upload by themselves once I'm online,
so that my history is complete without extra work.

**Acceptance criteria**
- Given waiting sessions, when the app starts (logged in), I log in, open or pull down the History tab, finish a measurement or press "Upload now", then they're uploaded oldest first.
- Given an upload fails, then the remaining sessions stay waiting and nothing is lost.
- Given Supabase already has the session (answer lost), then it counts as uploaded and isn't stored twice.
- Given the History tab, then waiting sessions are shown with a "Waiting to upload" tag, newest first together with the uploaded ones.
- Given the history can't load but sessions are waiting, then those are shown with the error above them.
- Given I delete a waiting session after confirming, then it's removed from the phone without contacting Supabase.

**Test scenarios:** Jest (upload order, stop at failure, duplicate, merge, delete), Cypress (History tab with a waiting session; upload when the connection is back).
**Traceability:** CAP-OFF-002, BR-OFF-001/003, AF-OFF-002/004/005, INT-OFF-001.
**Regression suite:** yes, automated.

---

## Execution order

Story_001 → Story_002.

## Open questions

None.
