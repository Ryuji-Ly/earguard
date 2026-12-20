# Stories: background-measuring

Delivery context: MVP of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 5, [ADR003](../../architecture/ADR003-background-levels-from-audio-stream.md).

## Epic: Measuring with the phone in a pocket

**Purpose:** a live measurement keeps counting while EarGuard is in the background or the screen is off.

**Source requirements:** CAP-BG-001, AF-BG-001..003, BR-BG-001..003, INT-BG-001/002, NFR-PERF-004, NFR-REL-001, NFR-COMP-001.

---

### Story_001: Keep measuring with the screen off

- **Epic:** Measuring with the phone in a pocket
- **Delivery context:** MVP
- **Layer tags:** Service (device), Utils, Integration (EAS development build)
- **Dependencies:** `native-microphone` done

**Description**
As a festival visitor with my phone in my pocket,
I want my measurement to keep counting while the screen is off or I use another app,
so that my dose and safe time reflect the whole time I'm at the festival.

**Deliverables**
- `expo-audio` plugin with `enableBackgroundRecording: true`; new development build.
- `rootMeanSquare` in `src/utils/soundLevel.ts`, used by both services.
- Native service: recorder in background mode (foreground service and notification), levels from the audio stream's buffer events, at most every 250 ms. The AppState pause is removed.

**Business rules**
- BR-BG-001: background readings count like foreground readings.
- BR-BG-002: microphone in the background only during a user-started measurement, with the notification.
- BR-BG-003: no audio kept or uploaded; the recorder file is deleted on stop.

**Acceptance criteria**
- Given a running measurement, then Android shows an ongoing "Recording audio" notification.
- Given the screen is turned off for 2 minutes during loud sound, when the user returns, then the duration grew by about 2 minutes and the dose rose.
- Given the user switches to another app for a minute, then the same applies.
- Given the user stops, then the notification and the microphone indicator disappear and the session is saved with the full duration.
- Given 30 minutes with the screen off, then the measurement is still running (NFR-REL-001).
- Given the web build, then typecheck, build and Cypress stay green.

**Test scenarios**
- Automated: Cypress meter tests (web uses the shared RMS).
- Manual on the phone: the criteria above.

**Regression suite:** yes, manual Android checklist.
**Traceability:** CAP-BG-001, BR-BG-001..003, INT-BG-001, NFR-PERF-004, NFR-REL-001, ADR003.
**Demo scope:** measure, lock the phone, come back, totals include the locked time.
**Business value:** the meter is useful at a real festival.
**Out of scope:** notification permission prompt (Story_002), warnings (`exposure-notifications`).

---

### Story_002: Ask to show the measuring notification

- **Epic:** Measuring with the phone in a pocket
- **Delivery context:** MVP
- **Layer tags:** Service (device)
- **Dependencies:** Story_001

**Description**
As a festival visitor on Android 13 or newer,
I want to be asked whether EarGuard may show notifications,
so that I can see in the notification shade that it is measuring.

**Deliverables**
- At the start of a measurement, after the microphone permission, the notification permission is asked (Android 13+, once; Android remembers the answer).

**Business rules**
- AF-BG-001: refusing doesn't stop or block measuring.

**Acceptance criteria**
- Given a phone where notifications weren't decided yet, when the user starts measuring, then Android asks whether EarGuard may send notifications.
- Given the user allows it, then the "Recording audio" notification is visible while measuring.
- Given the user refuses, then measuring still starts and continues in the background.

**Test scenarios**
- Manual on the phone: reinstall or reset notifications in app info, start, allow / refuse.

**Regression suite:** yes, manual Android checklist.
**Traceability:** INT-BG-002, AF-BG-001, OQ-002.
**Demo scope:** the permission prompt and the notification.
**Business value:** the user sees that the microphone is in use; also prepares `exposure-notifications`.
**Out of scope:** custom notification text (OQ-001).

---

### Story_003: Stop measuring from the notification

- **Epic:** Measuring with the phone in a pocket
- **Delivery context:** MVP
- **Layer tags:** Service (device), State
- **Dependencies:** Story_001

**Description**
As a festival visitor with a measurement running in the background,
I want "Stop" in the notification to end and save my measurement,
so that I don't have to open the app and my totals stay correct.

**Deliverables**
- The native service reports when the recorder ended by itself; the meter store then stops and saves the session.

**Acceptance criteria**
- Given a measurement of more than 10 s in the background, when the user presses "Stop" in the notification, then the notification and microphone indicator disappear.
- Given that, when the user opens EarGuard, then the meter is in demo mode and the session is in History once.

**Test scenarios**
- Manual on the phone: the criteria above.

**Regression suite:** yes, manual Android checklist.
**Traceability:** AF-BG-004.
**Out of scope:** own notification text or buttons (OQ-001).

---

## Execution order

Story_001 → Story_002 → Story_003 (found while checking Story_002). All change the native service; one development build covers all.

## Open questions

None.
