# Stories: daily-dose

Delivery context: nice-to-have of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 9.

## Epic: The whole day counts

**Purpose:** the user sees, and is warned about, everything their ears got in the last 24 hours, not one measurement at a time.

---

### Story_001: See my dose of the last 24 hours

- **Layer tags:** Utils, State, Front-End
- **Dependencies:** `offline-sessions` done

As a festival visitor who measures act by act,
I want to see how much of my daily dose I've used in total,
so that I know when I've had enough.

**Acceptance criteria**
- Given sessions in the last 24 hours, then the Meter tab shows their total as "Last 24 hours" with a bar and advice in words.
- Given a session that started more than 24 hours ago, then it isn't counted.
- Given a running measurement, then its dose is added as it goes.
- Given sessions waiting to upload, then they count; a session that is both uploaded and waiting counts once.
- Given no sessions, then the card shows 0%.
- Given the history can't be loaded, then the card says only what's on the phone is counted.
- Advice: under 50% "plenty left", 50–99% "more than half", 100% and up "used up".

**Test scenarios:** Jest (sum and window, advice limits), Cypress (card with sessions answered by the test).
**Traceability:** CAP-DAY-001, BR-DAY-001..004, AF-DAY-001/002.
**Regression suite:** yes, automated.

---

### Story_002: Break reminder on the total

- **Layer tags:** Utils, State
- **Dependencies:** Story_001

As a festival visitor,
I want the break reminder to count my earlier sessions too,
so that a second or third measurement still warns me in time.

**Acceptance criteria**
- Given 90% used earlier today, when this measurement adds 10% or more, then the break reminder is given.
- Given no earlier sessions, then the reminder comes at 100% of this measurement (unchanged).
- Given over 100% already, when loud measuring continues, then the reminder comes at the first check.
- Given the total is over 100% but this measurement isn't adding dose (quiet), then no reminder.
- Given sessions that load during the measurement, then they count from then on.

**Test scenarios:** Jest (rule with earlier dose, store chain with earlier sessions).
**Traceability:** CAP-DAY-002, BR-NTF-002 (changed), AF-DAY-003, R-013.
**Regression suite:** yes, automated.

---

## Execution order

Story_001 → Story_002.

## Open questions

None.
