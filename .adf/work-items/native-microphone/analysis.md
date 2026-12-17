# Analysis: native-microphone

Status: complete, all open questions resolved (2026-12-07). Scope narrowed on 2026-12-07: getting the app onto Android moved to `android-baseline`, which comes first.

## 1. Purpose & Scope

Naming conventions: as in `.adf/templates/analysis_template_v1.0.md`. Area code for identifiers: `MIC` (microphone). `APP` identifiers moved to `android-baseline`.

### 1.1 Purpose

The live sound meter only works in the browser. On the native build the microphone service is a stub that always reports `unsupported`, so the app falls back to demo readings. This work item makes the live meter work on an Android phone. The app itself already runs on Android after `android-baseline`.

### 1.2 Business Objective

The course deliverable is an Android `.apk`. The core of EarGuard is measuring how loud it is around the user, so a native build without a working microphone has no real value. This is also the base for the next work items (background measuring, notifications), which both depend on native measuring.

### 1.3 In Scope

- Asking the Android microphone permission when the user starts a live measurement.
- Live measuring on Android with the same behaviour as the PWA: an estimated dB value updated several times per second, sound level, advice, safe listening time, running session totals.
- Saving the finished measurement as a session, exactly as on the web (same rules, same table).
- Clear messages and the demo fallback when the permission is refused or the microphone can't be used.

### 1.4 Out of Scope

- Building and installing the app on Android, SDK upgrade (work item `android-baseline`).
- Measuring while the app is in the background or the screen is off (work item `background-measuring`).
- Notifications and reminders (work item `exposure-notifications`).
- Offline saving and sync, daily dose total (nice-to-haves, later work items).
- Calibration per device; dB values stay estimates.
- iOS.
- Publishing to the Google Play Store.
- Changes to the web version's behaviour.

### 1.5 Actors & Stakeholders

| Actor / Stakeholder | Description |
| --- | --- |
| `USER` | Logged-in festival visitor who measures the sound level around them on an Android phone. |
| Android OS | Grants or refuses microphone access; the user can change it later in system settings. |
| Student (developer) | Validates the meter on a real phone. |

### 1.6 Assumptions

- The PWA behaviour of the live meter (described in `README.md` and `.adf/project-context.md`) is the reference behaviour for Android.

### 1.7 Constraints

- Android only; deliverable is an `.apk` (project context).
- Same codebase as the PWA; the web build must keep working (project context, Decisions).
- Current Expo SDK after `android-baseline` (ADR001); Expo packages installed with `npx expo install` (project context).
- Device and microphone access only through `src/services/`; state in `src/state/`; lecturer codebase rules apply.
- Expo Go can't run custom native audio modules: phone testing needs a development build (project context, Decisions).

### 1.8 Dependencies

- `android-baseline` done: the app builds and runs on the student's Android phone (development build).
- Supabase project active (keep-alive job already in place).
- Followed by `background-measuring` and `exposure-notifications`, which build on this.

### 1.9 Source Material

- `.adf/project-context.md` (scope, decisions, known gaps)
- `README.md` (features, roadmap)
- Existing behaviour: `src/services/microphoneService.web.ts`, `src/services/microphoneService.ts`, `src/state/useMeterStore.ts`, `src/types/Microphone.ts`, `src/utils/exposure.ts`
- `app.json`, `eas.json` (current build config)
- Outer `CLAUDE.md` (course requirements, lecturer rules)

## 2. Domain Model

### 2.1 Domain Overview

No new persistent data. This work item reuses the existing concepts:

```text
User 1 --- 0..n MeasurementSession
```

A live measurement produces readings, which are summarised into one `MeasurementSession` when measuring stops. Individual readings are not stored.

### 2.2 Persistent Entities

#### 2.2.1 `MeasurementSession` (existing, unchanged)

Functional purpose, attributes and rules are as already implemented (`supabase/migrations/20261102120000_measurement_sessions.sql`): start time, duration, average dB (Leq), peak dB, dose %. Sessions measured on Android are stored the same way as sessions measured in the browser.

The platform a session was measured on is not stored (OQ-006).

### 2.3 Non-persistent concept: `MicrophoneStatus` (existing)

`IDLE → REQUESTING → LISTENING → IDLE`, or `REQUESTING → UNSUPPORTED | DENIED | UNAVAILABLE`. Android adds one situation the web doesn't have in the same way: permission refused permanently ("don't ask again"), where the app can no longer show the permission prompt. See OQ-002.

## 3. Functional Capabilities

### 3.1 `StartLiveMeasurement` (CAP-MIC-001)

#### Objective

The user sees the estimated sound level around them, live, on the Meter tab.

#### Capability Trigger

User presses the start button on the Meter tab.

#### Actors

`USER`, Android OS (permission).

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `USER` | Yes | Logged in (the Meter tab is only reachable when logged in). |

#### Preconditions

- No live measurement is running.

#### Functional Flow

1. The user presses start.
2. If microphone permission hasn't been decided yet, Android shows its permission prompt.
3. The user allows access.
4. The meter switches to live mode and shows a new estimated dB value several times per second, with the sound level, advice and safe listening time.
5. The running session totals (duration, average, dose) update while measuring.

#### Alternative Flows

```text
AF-MIC-001 — Permission refused
The user refuses the prompt. No measurement starts; the meter stays in demo mode
and shows the "microphone access denied" message (as on the web).

AF-MIC-002 — Permission refused permanently
Android no longer shows the prompt. The meter stays in demo mode and explains that
access must be turned on in the phone's settings, with a button that opens the
app's settings page (OQ-002).

AF-MIC-003 — Microphone unavailable
Permission is granted but recording can't start (e.g. microphone in use by a call
or another app). The meter stays in demo mode and shows the "microphone unavailable" message.

AF-MIC-004 — Start pressed while starting
A second press while the permission prompt is open or measuring has started has no effect.
```

#### Business Rules

```text
BR-MIC-001
The microphone is only accessed after the user explicitly starts a measurement.

BR-MIC-002
The displayed value is an estimate and is labelled as such (as on the web).

BR-MIC-003
Readings on Android are classified, and count towards safe time and dose, with the same
rules as on the web (src/utils/exposure.ts). No Android-specific thresholds.
```

#### Postconditions

- Success: status `LISTENING`, mode live, a new running session started.
- Failure: status shows the reason, mode demo, no session started, microphone not held.

### 3.2 `StopLiveMeasurement` (CAP-MIC-002)

#### Objective

End the measurement, release the microphone and keep the result.

#### Capability Trigger

User presses stop, or logs out while measuring (existing behaviour).

#### Functional Flow

1. The user presses stop.
2. The microphone is released (Android's "microphone in use" indicator disappears).
3. The session summary is shown and saved, as on the web.

#### Alternative Flows

```text
AF-MIC-005 — Session too short
Sessions under 10 s are not saved (existing rule, unchanged).

AF-MIC-006 — Save fails
Existing behaviour: error message with a retry button. (Offline saving is out of scope.)
```

#### Business Rules

```text
BR-MIC-004
After stopping, the app no longer records audio.
```

### 3.3 `LeaveAppWhileMeasuring` (CAP-MIC-003)

#### Objective

Defined behaviour when the user switches to another app or turns off the screen during a measurement, until `background-measuring` exists.

#### Functional Flow

1. The user switches to another app or turns the screen off while measuring.
2. The measurement stays running; no readings arrive while the app is in the background.
3. The time away is not counted in duration, average or dose (OQ-003).
4. When the user returns, readings continue in the same session.

### 3.4 `InstallAppOnAndroid` (CAP-APP-001)

Moved to `.adf/work-items/android-baseline/analysis.md` (CAP-APP-001, BR-APP-001..003 keep their ids there).

## 4. Validation & Error Behaviour

### 4.1 Validation Principles

- Every microphone failure ends in a defined state: demo mode plus a message that says why. The app never stays stuck in "requesting".
- A failed start leaves no running session and does not hold the microphone.

### 4.2 Error Categories

Existing `MicrophoneError` values: `unsupported`, `denied`, `unavailable`. "Denied permanently" must be distinguishable from "denied", because it shows a different message and the settings button (OQ-002). How it is represented is an architecture decision.

### 4.3 Partial Failure Behaviour

Not applicable beyond the existing save/retry behaviour.

## 5. Security & Data Protection

### 5.1 Authentication Requirements

Unchanged: the meter requires a logged-in user.

### 5.2 Authorization Model

Unchanged: Row Level Security, users only see their own sessions.

### 5.3 Sensitive Data

Microphone audio. Audio is only used to compute a level and is never stored, saved to a file or sent anywhere. Only the session summary is stored.

```text
BR-MIC-005
No audio recording is kept or uploaded; only computed levels are used.
```

### 5.4 Audit Requirements

None.

### 5.5 Data Retention & Deletion

Unchanged.

## 6. Integrations & External Dependencies

### 6.1 Android microphone permission (INT-MIC-001)

- Purpose: Android requires explicit user consent for recording audio.
- Direction: app asks, OS answers.
- Trigger: first live measurement, and every start while not granted.
- Failure behaviour: AF-MIC-001, AF-MIC-002.
- Reason text (OQ-004): "EarGuard uses the microphone to measure how loud it is around you. Audio is never recorded or stored." Shown under the start button, because Android's prompt has no reason text (DEC-004).

### 6.2 Supabase (existing)

Unchanged. Login, sign-up and sessions must work from the Android app as on the web.

### 6.3 EAS Build (INT-APP-001)

Moved to `android-baseline`.

## 7. Business Events

| Event | Triggering Business Fact | Relevant Information | Potential Consumers |
| --- | --- | --- | --- |
| `MeasurementStarted` | User started a live measurement | start time | Meter UI; later: background measuring |
| `MeasurementStopped` | User stopped a live measurement | session summary | Sessions (save), History |

Both already exist implicitly in the PWA; listed because `background-measuring` and `exposure-notifications` will react to them.

## 8. Non-Functional Requirements

### 8.1 Performance

```text
NFR-PERF-001
After permission is granted, the first live value appears within 2 seconds.

NFR-PERF-002
The live value updates at least 2 times per second while measuring (the PWA does about 4).
```

### 8.8 Accessibility

Unchanged rules apply to new messages (e.g. permanent denial): text, not colour only; readable by a screen reader.

### 8.9 Compatibility

```text
NFR-COMP-001
The web build keeps the current microphone behaviour; all 22 existing Cypress tests stay green.

NFR-COMP-002
Moved to `android-baseline`.
```

## 9. Open Questions & Decisions

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | Android package name? Recommendation: `com.ryujily.earguard` (reverse domain style, your GitHub name). Can't change once installed. | RESOLVED | `com.ryujily.earguard`. Applied in `android-baseline`. | Student |
| OQ-002 | Permanently denied permission: offer a button that opens the app's settings page? Recommendation: yes, it's the only way out for the user. | RESOLVED | Yes: show a button that opens the app's settings page. | Student |
| OQ-003 | Switching app / screen off during a measurement, until `background-measuring` exists. Options: (a) keep the session; the time away isn't counted (Android stops giving audio to background apps); (b) stop and save the session automatically. Recommendation: (a), it matches the PWA and the next work item replaces it anyway. | RESOLVED | (a) Keep the session; time away isn't counted. | Student |
| OQ-004 | Text of the permission reason. Recommendation: "EarGuard uses the microphone to measure how loud it is around you. Audio is never recorded or stored." | RESOLVED | "EarGuard uses the microphone to measure how loud it is around you. Audio is never recorded or stored." | Student |
| OQ-005 | Do you have an Expo account (expo.dev)? Needed for EAS builds. | RESOLVED | Yes, account created on expo.dev (Google login). Used in `android-baseline`. | Student |
| OQ-006 | Store on which platform (web/Android) a session was measured? Recommendation: no, nothing uses it now (YAGNI). | RESOLVED | No. | Student |
| DEC-001 | Build route: EAS cloud build, `.apk` via the preview profile. | RESOLVED | From project context. | Student |
| DEC-002 | Web version keeps working unchanged. | RESOLVED | From project context. | Student |
| DEC-003 | Split: getting the app running on Android is its own work item `android-baseline`, done first. | RESOLVED | Student, 2026-12-07. | Student |
| DEC-004 | Android's permission prompt can't show a custom reason (only iOS can). Where does the OQ-004 text go? Recommendation: a short note under "Measure live", on both platforms. | RESOLVED | Note under the start button (recommendation accepted, 2026-12-17). | Student |

## 10. Traceability

| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| CAP-MIC-001 | Project context: scope "Microphone measuring on Android" | ADR002 | — | — |
| CAP-MIC-002 | Existing PWA behaviour | — | — | — |
| CAP-MIC-003 | OQ-003 | — | — | — |
| CAP-APP-001 | Moved to `android-baseline` | — | — | — |
| NFR-COMP-001 | Project context: keep PWA working | — | — | Existing Cypress suite |
