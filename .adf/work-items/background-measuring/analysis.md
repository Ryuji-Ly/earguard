# Analysis: background-measuring

Status: complete, open questions resolved with the recommended option (student, 2026-12-17: "whatever is recommended is what is chosen").

## 1. Purpose & Scope

Area code for identifiers: `BG` (background).

### 1.1 Purpose

After `native-microphone`, a live measurement pauses as soon as the user leaves the app or turns the screen off. At a festival the phone is in a pocket most of the time, so the measured exposure misses almost everything. This work item keeps measuring while EarGuard is in the background or the screen is off.

### 1.2 Business Objective

Exposure (dose, safe time) is only meaningful if it covers the time the user is actually at the festival. It is also the base for `exposure-notifications`, which must warn the user while the phone is in their pocket.

### 1.3 In Scope

- A running live measurement continues when the user switches app, locks the phone or turns the screen off.
- Readings taken in the background count towards duration, average and dose, as in the foreground.
- While measuring, Android shows an ongoing notification, so the user knows the microphone is in use.
- Stopping works as before, from the app.

### 1.4 Out of Scope

- Warnings and reminders (work item `exposure-notifications`).
- Starting a measurement from the notification or automatically.
- Continuing after the user closes the app from the recent apps list or Android kills it; the running session is then lost (OQ-003).
- Offline saving, daily total (nice-to-haves).
- iOS.

### 1.5 Actors & Stakeholders

| Actor | Description |
| --- | --- |
| `USER` | Logged-in festival visitor measuring with the phone in their pocket. |
| Android OS | Only lets an app use the microphone in the background while it shows an ongoing notification (foreground service of type microphone). |

### 1.6 Assumptions

- The phone stays powered on; battery saver settings of some brands may still stop the app (see NFR-REL-001).

### 1.7 Constraints

- Same as `native-microphone`: device access only in `src/services/`, web unchanged, Expo packages via `npx expo install`.
- Native config changes (background recording permission) need a new development build.

### 1.8 Dependencies

- `native-microphone` done.
- Followed by `exposure-notifications`.

### 1.9 Source Material

- `.adf/project-context.md` (scope: "Measuring in the background (screen off)")
- `.adf/work-items/native-microphone/analysis.md` (CAP-MIC-003, replaced here)
- `expo-audio` 58 source in `node_modules/expo-audio` (background recording, audio stream)

## 2. Domain Model

No new data. `MeasurementSession` unchanged. The tally (`src/utils/exposure.ts`) keeps counting readings; background readings are ordinary readings.

## 3. Functional Capabilities

### 3.1 `MeasureInBackground` (CAP-BG-001)

#### Objective

The running measurement keeps counting while EarGuard isn't on screen.

#### Trigger

The user leaves the app or turns the screen off while a live measurement runs.

#### Functional Flow

1. The user starts a live measurement (as in `native-microphone`).
2. Android shows an ongoing notification while measuring.
3. The user locks the phone or opens another app.
4. Measuring continues; readings keep updating duration, average and dose.
5. The user returns: the meter shows the current value and the totals include the time away.
6. The user stops: the notification disappears, the session is saved as before.

#### Alternative Flows

```text
AF-BG-001 — Notifications not allowed
The user refuses the notification permission (Android 13+). Measuring still works in the
background; Android only hides the notification from the shade (OQ-002).

AF-BG-002 — App closed or killed
The user swipes EarGuard away from recent apps, or Android kills it. The running session is
lost; nothing is saved (OQ-003).

AF-BG-003 — Microphone taken by a call
A phone call takes the microphone. Readings may drop to the lowest value during the call;
measuring continues afterwards. Not handled specially.

AF-BG-004 — Stopped from the notification
The user presses "Stop" in the notification (a button expo-audio adds). The measurement ends and
is saved, exactly as with the stop button in the app.
```

#### Business Rules

```text
BR-BG-001
Background readings count exactly like foreground readings (same rules, src/utils/exposure.ts).
This replaces CAP-MIC-003 / OQ-003 of native-microphone ("time away isn't counted").

BR-BG-002
The microphone is only used in the background while a measurement the user started is running,
and Android's ongoing notification is shown for the whole time (when notifications are allowed).

BR-BG-003
Audio is still never kept or uploaded (BR-MIC-005).
```

## 4. Validation & Error Behaviour

Unchanged from `native-microphone`: every start failure ends in demo mode with a message.

## 5. Security & Data Protection

Microphone in the background is privacy-sensitive. BR-BG-002 makes it visible; BR-BG-003 keeps audio local and temporary.

## 6. Integrations

### 6.1 Android foreground service (INT-BG-001)

Android requires a foreground service of type `microphone`, started while the app is visible, to record in the background. `expo-audio` provides it (`enableBackgroundRecording`), including the notification. Its text is fixed by expo-audio ("Recording audio", "Tap to return to app") (OQ-001).

### 6.2 Notification permission (INT-BG-002)

Android 13+ asks the user before an app may show notifications. Asked when the first measurement starts (OQ-002).

## 8. Non-Functional Requirements

```text
NFR-PERF-004
In the background the value keeps updating at least once per second (it isn't shown, but counted).

NFR-REL-001
Measuring continues for at least 30 minutes with the screen off on the student's phone.

NFR-COMP-001 (unchanged)
Web build and Cypress suite stay green.
```

## 9. Open Questions & Decisions

| ID | Question | Status | Decision | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | Notification text is fixed by expo-audio ("Recording audio"). Custom text needs own native code. Recommendation: accept the fixed text. | RESOLVED | Accept fixed text. | Student (recommended) |
| OQ-002 | When to ask for the notification permission? Recommendation: when the first measurement starts, right after the microphone; measuring continues if refused. | RESOLVED | As recommended. | Student (recommended) |
| OQ-003 | App swiped away / killed during a measurement: try to save? Recommendation: no, the session is lost (keeping it needs offline storage, a nice-to-have). | RESOLVED | As recommended. | Student (recommended) |
| OQ-004 | Automatic stop after a maximum time? Recommendation: no (YAGNI); the user stops. | RESOLVED | No automatic stop. | Student (recommended) |

## 10. Traceability

| Analysis ID | Source | Architecture | Story |
| --- | --- | --- | --- |
| CAP-BG-001 | Project context scope | ADR003 | — |
| BR-BG-001 | Replaces native-microphone OQ-003 | ADR003 | — |
| INT-BG-001/002 | Android platform rules | ADR003 | — |
