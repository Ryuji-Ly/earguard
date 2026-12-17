# Stories: native-microphone

Delivery context: MVP of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 4, [ADR002](../../architecture/ADR002-native-metering-with-expo-audio.md).

## Epic: Live meter on Android

**Purpose:** the live sound meter works on an Android phone with the same behaviour as the PWA.

**Scope:** microphone permission, live measuring with the expo-audio recorder, stopping and saving, the refusal and failure messages, and what happens when the user leaves the app while measuring. No background measuring, no notifications.

**Source requirements:** CAP-MIC-001..003, AF-MIC-001..006, BR-MIC-001..005, INT-MIC-001, NFR-PERF-001/002, NFR-COMP-001.

---

### Story_001: Measure live on Android

- **Epic:** Live meter on Android
- **Delivery context:** MVP
- **Layer tags:** Service (device), Utils, Integration (EAS development build)
- **Dependencies:** `android-baseline` done

**Description**
As a festival visitor with an Android phone,
I want to press "Measure live" and see the estimated sound level around me,
so that I know how loud it is and how long I can safely stay.

**Deliverables**
- `expo-audio` installed with its config plugin; the reason text from OQ-004 shown under the start button (DEC-004).
- `expo-dev-client` and a `development` EAS profile that uses the `development` environment, so the app can be tested on the phone with native modules.
- `src/utils/soundLevel.ts`: the shared rule dBFS → estimated dB (+100, clamp 30–130) and smoothing. The web service uses it instead of its own copy.
- `src/services/microphoneService.ts`: native implementation (permission, recorder with metering, polling every 250 ms, cleanup on stop). Only file that imports `expo-audio`.
- The recording file in the app cache is deleted on stop.

**Business rules**
- BR-MIC-001: the microphone is only used after the user presses start.
- BR-MIC-002: the value is labelled as an estimate (existing note).
- BR-MIC-003: same classification, safe time and dose rules as the web (`src/utils/exposure.ts`).
- BR-MIC-004: after stop, no audio is recorded (Android's mic indicator disappears).
- BR-MIC-005: no audio is kept or uploaded.

**Acceptance criteria**
- Given the development build on the phone, when the user presses "Measure live" for the first time, then Android asks for microphone permission, and the reason is shown under the button (DEC-004).
- Given permission is granted, when measuring starts, then a first value appears within 2 seconds (NFR-PERF-001) and updates at least twice per second (NFR-PERF-002).
- Given a loud sound near the phone, then the value rises; in a quiet room it drops.
- Given the user presses stop after more than 10 s, then the session summary is shown and saved, and appears in History (AF-MIC-005/006 unchanged).
- Given measuring has stopped, then Android's microphone indicator is gone.
- Given the web build, then the 22 Cypress tests stay green (NFR-COMP-001).

**Test scenarios**
- Automated: existing Cypress meter tests (web service now uses the shared rule).
- Manual on the phone: first start with permission prompt, live values, loud/quiet, stop and save, History, mic indicator.

**Regression suite:** yes, the live meter joins the manual Android checklist.
**Traceability:** CAP-MIC-001, CAP-MIC-002, BR-MIC-001..005, INT-MIC-001, DEC-004, NFR-PERF-001/002, NFR-COMP-001, ADR002.
**Demo scope:** live meter on the phone, a saved session in History.
**Business value:** the core feature of EarGuard works in the native app.
**Out of scope:** refusal messages (Story_002), leaving the app (Story_003), background measuring.

---

### Story_002: Explain when the microphone can't be used

- **Epic:** Live meter on Android
- **Delivery context:** MVP
- **Layer tags:** Service (device), Front-End
- **Dependencies:** Story_001

**Description**
As a festival visitor who refused the microphone, or whose microphone is busy,
I want to see why live measuring didn't start and what I can do,
so that I'm not stuck and still have the demo readings.

**Deliverables**
- `MicrophoneError` gains `'blocked'`: refused and Android won't ask again.
- `src/services/deviceSettingsService.ts`: `openAppSettings()`.
- `LiveMeterControl`: message for `'blocked'` with an "Open settings" button (`testID`); the "denied" message no longer only mentions the browser.
- Meter store action to open the settings.

**Business rules**
- Every failure ends in demo mode with a message; the microphone isn't held (analysis 4.1).
- On the web `'blocked'` is never returned.

**Acceptance criteria**
- Given the prompt, when the user refuses, then the meter shows "Microphone blocked" with a "Try again" button and stays in demo mode (AF-MIC-001).
- Given the user refused permanently, when pressing "Measure live", then the message says to turn it on in the phone's settings and "Open settings" opens EarGuard's app settings page (AF-MIC-002).
- Given access was turned on in settings, when the user returns and presses "Try again", then measuring starts.
- Given recording can't start, then "No microphone found" is shown with "Try again" (AF-MIC-003).
- Given a second press while starting, then nothing extra happens (AF-MIC-004, existing store guard).
- Given the web build, then the "blocked" Cypress test still passes.

**Test scenarios**
- Automated: existing Cypress refusal test (web).
- Manual on the phone: refuse once, refuse twice ("don't ask again"), Open settings, allow, try again.

**Regression suite:** yes, manual Android checklist.
**Traceability:** AF-MIC-001..004, OQ-002, analysis 4.2, NFR accessibility (text and icon, not colour only).
**Demo scope:** refusing and recovering via settings.
**Business value:** the user is never stuck on a meter that doesn't work.
**Out of scope:** asking again automatically, explaining before the prompt.

---

### Story_003: Leave the app while measuring

- **Epic:** Live meter on Android
- **Delivery context:** MVP
- **Layer tags:** Service (device)
- **Dependencies:** Story_001

**Description**
As a festival visitor who checks another app during a measurement,
I want the session to continue when I come back, without the time away counting,
so that the totals only include time that was actually measured.

**Deliverables**
- The native service stops polling and pauses the recorder when the app goes to the background, and resumes when it comes back.

**Business rules**
- OQ-003 (a): the session stays; time away isn't counted. The existing cap of 5 s per reading (`src/utils/exposure.ts`) limits what the first reading after returning can add.

**Acceptance criteria**
- Given a running measurement, when the user switches app or turns the screen off for a minute and comes back, then the same session continues with new values.
- Given that, then the duration grew by at most a few seconds for the minute away.
- Given the app is in the background, then Android's microphone indicator is off.

**Test scenarios**
- Manual on the phone: measure, home button for ~1 min, come back, check duration; same with the screen off.

**Regression suite:** yes, manual Android checklist.
**Traceability:** CAP-MIC-003, OQ-003.
**Demo scope:** leaving and returning during a measurement.
**Business value:** honest totals until `background-measuring` replaces this.
**Out of scope:** measuring in the background (`background-measuring`).

---

## Execution order

Story_001 → Story_002 → Story_003. Story_002 and Story_003 both change the native service, so they run one after the other. One development build covers all three for the phone check.

## Open questions

None.
