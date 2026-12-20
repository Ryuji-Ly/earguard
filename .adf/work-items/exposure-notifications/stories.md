# Stories: exposure-notifications

Delivery context: MVP of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 6, [ADR004](../../architecture/ADR004-local-notifications-from-readings.md), [ADR005](../../architecture/ADR005-jest-for-native-code.md).

## Epic: Warned in time

**Purpose:** the user is warned while there's still something to do about it, also with the phone in a pocket.

---

### Story_001: Warn to put earplugs in

- **Layer tags:** Utils, State, Service (device), Front-End, Integration (new Android build)
- **Dependencies:** `background-measuring` done

As a festival visitor with my phone in my pocket,
I want a warning when it stays very loud around me,
so that I put my earplugs in before it does damage.

**Acceptance criteria**
- Given a running measurement, when the average over 30 s is 94 dB or more, then one earplug warning is given.
- Given 93 dB, or a short peak that doesn't lift the average to 94 dB, then no warning is given.
- Given a warning was given, when it stays loud, then the next one comes an hour later, not sooner.
- Given an hour has passed and it isn't loud anymore, then no warning is given.
- Given a warning on Android, then a notification is shown on a channel with high importance and vibration.
- Given the notification fails, then measuring continues and the card is still shown.
- Given the Meter tab, then the warning is shown as a card until the user presses "Got it" or the measurement ends.

**Test scenarios:** Jest (rule, store, Android services), Cypress (card in the PWA).
**Traceability:** CAP-NTF-001, BR-NTF-001/003/005, AF-NTF-001..003, INT-NTF-001, NFR-REL-002.
**Regression suite:** yes, automated.

---

### Story_002: Remind to take a break

- **Layer tags:** Utils, State
- **Dependencies:** Story_001

As a festival visitor who has used up the safe dose,
I want a reminder to take a break,
so that my ears can recover.

**Acceptance criteria**
- Given the dose reaches 100%, then one break reminder is given.
- Given a dose just under 100%, then none is given.
- Given the dose is used up but no longer rising (somewhere quiet), then the reminder isn't repeated.
- Given both warnings are due, then only the break reminder is given at that moment.
- Given a new measurement, then both warnings can be given again.

**Test scenarios:** Jest (rule, store, Android services).
**Traceability:** CAP-NTF-002, BR-NTF-002..005.
**Regression suite:** yes, automated.

---

## Execution order

Story_001 → Story_002. One new Android build covers both.

## Open questions

None for these stories (OQ-004 in the analysis is separate).
