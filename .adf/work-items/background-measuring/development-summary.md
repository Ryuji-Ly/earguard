# Development summary: background-measuring

Date: 2026-12-17. Status: done, checked on the phone on 2026-12-20 (development build `02d6f7a4-f67b-4e58-ab8d-20ce4d50c38b`). All three stories change the same service and use the same build.

## Story_001: Keep measuring with the screen off

| File | Change | Why |
|---|---|---|
| `app.json` | `expo-audio` plugin: `enableBackgroundRecording: true`. | Adds the foreground service of type microphone and its permissions (INT-BG-001). New development build. |
| `src/utils/soundLevel.ts` | `rootMeanSquare`, `rmsToDbfs` (moved from the web service). | One rule for both platforms, now that both work on samples (ADR003). |
| `src/services/microphoneService.web.ts` | Uses the shared functions. | Behaviour unchanged. |
| `src/services/microphoneService.ts` | Recorder in background mode only to hold the foreground service; levels from `AudioModule.AudioStream` buffer events (16 kHz mono float), RMS over 250 ms windows; AppState pause removed; metering and polling removed. | JavaScript timers stop in the background (React Native `JavaTimerManager.onHostPause`), native events don't (ADR003). BR-BG-001 replaces native-microphone OQ-003. |

## Story_002: Ask to show the measuring notification

| File | Change | Why |
|---|---|---|
| `src/services/microphoneService.ts` | `requestNotificationPermission()` with React Native's `PermissionsAndroid` (Android 13+), after the microphone permission. Result ignored. | OQ-002, AF-BG-001: measuring works either way. No new dependency. |

## Story_003: Stop measuring from the notification

| File | Change | Why |
|---|---|---|
| `src/services/microphoneService.ts` | `startListening` takes `onEnded`, called on the recorder's "finished" event. | AF-BG-004. expo-audio's notification has a "Stop" button that only stops the recorder. The app stayed "Live" and would have counted silence as quiet time. |
| `src/state/useMeterStore.ts` | `onEnded` calls `stopLive`. | Same path as the stop button, so the session is saved. |

## Technical decisions and assumptions

- 250 ms windows are closed by the buffers' arrival (`Date.now()` when a buffer comes in), not by a timer, because timers don't run in the background.
- Recorder and stream capture at the same time. Android allows capture clients of the same app together; this is the main thing to confirm on the phone (R-006). Fallback in ADR003.

## Verification

- Typecheck: pass. Web build: pass. Cypress: 22/22 pass.
- First Cypress run hit the Metro dev server on port 8081 instead of the static build (3 failures); rerun against the build: all pass. Noted for next time: stop Metro before running Cypress, or they share the port.

### Manual checklist for the phone

| # | Check | Story | Result |
|---|---|---|---|
| 1 | Start: Android asks to allow notifications (Android 13+) | 002 | Pass |
| 2 | While measuring: "Recording audio" notification in the shade | 001/002 | Pass: stays until measuring stops |
| 3 | Screen off 2 min with sound (music/video on another device), back: duration +~2 min, dose rose | 001 | Pass: 4 min with the screen off, duration correct. Speaking to the phone in the background raised the level, so it gets real audio (R-006 cleared). Dose not checked: the sound was below 85 dB, where no dose is counted |
| 4 | Other app 1 min, back: same | 001 | Pass (2 min) |
| 5 | Stop: notification and mic indicator gone; session saved with full duration | 001 | Notification gone, duration correct; mic indicator not reported |
| 6 | 30 min screen off: still measuring | 001 | Pass for 22 min; the full 30 min of NFR-REL-001 was not run |
| 7 | Refuse notifications (app info → Notifications off): measuring still works in the background | 002 | Not checked |
| 8 | "Stop" in the notification: session ends and is in History once | 003 | Pass (first try failed because the phone still ran the version before the fix) |

## Found on the phone: values lower than before

Music at a modest volume often showed 30-40 dB; the previous build showed 60-70 dB in the same room (with a heater on). Part of this can be a quieter room, but the calculation also changed:

- Before (`native-microphone`): the recorder's metering, which is the **peak** amplitude (`maxAmplitude` in expo-audio's `AudioRecorder.kt`).
- Now: the **RMS** (average energy) of the samples, the same as the web meter.

RMS is always lower than the peak for the same sound, often by 10 dB or more for speech and music. RMS is the right measure for exposure and matches the PWA, but the +100 dB offset was never checked against a real sound level. If it is too low, EarGuard shows a longer safe time than is true. Compared on 2026-12-20 for about 2 minutes: EarGuard on Android, the PWA and a sound meter app were very close. Offset stays +100. Not compared at festival levels (90 dB and up).

## Known limits

- Notification text is expo-audio's ("Recording audio", "Tap to return to app") (OQ-001).
- Closing EarGuard from recent apps loses the running session (OQ-003).
