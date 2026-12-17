# Development summary: native-microphone

Date: 2026-12-17. Status: done. All three stories checked on the phone (development build). All three stories were built together because they change the same service; one development build covers them.

## Story_001: Measure live on Android

| File | Change | Why |
|---|---|---|
| `package.json`, lock file | `expo-audio`, `expo-dev-client`, `expo-file-system` (with `npx expo install`). Patch updates for 6 Expo packages flagged by expo-doctor (expo 58.1.4, expo-router 58.1.1, react-native 0.88.2, …). | Native recorder, development build, deleting the cache file. The patch updates make the native build match SDK 58. |
| `app.json` | `expo-audio` plugin (microphone permission, no background recording/playback yet); `expo-status-bar` plugin added by `expo install`. | `RECORD_AUDIO` permission in the Android manifest. Background comes with `background-measuring`. |
| `eas.json` | `development` profile uses the `development` environment. | Supabase variables in the development build. |
| `src/utils/soundLevel.ts` (new) | `estimateDbFromDbfs`, `smoothDb`, `READING_INTERVAL_MS`. | ADR002: one rule for both platforms. |
| `src/services/microphoneService.web.ts` | Uses the shared rule instead of its own constants. | Same behaviour, rule in one place. |
| `src/services/microphoneService.ts` | Native implementation: permission, recorder with metering, poll every 250 ms, stop + delete file. | CAP-MIC-001/002, BR-MIC-001..005. |
| `src/components/meter/LiveMeterControl.tsx` | Note under "Measure live" with the OQ-004 text (`live-privacy-note`). | DEC-004: Android's prompt can't show a reason. |
| `cypress/e2e/meter.cy.ts` | Checks the note is visible. | New element gets a test. |

## Story_002: Explain when the microphone can't be used

| File | Change | Why |
|---|---|---|
| `src/types/Microphone.ts` | `MicrophoneError` gains `'blocked'`. | AF-MIC-002, analysis 4.2. |
| `src/services/deviceSettingsService.ts` (new) | `openAppSettings()` with `Linking.openSettings()`. | Device access only in services. |
| `src/state/useMeterStore.ts` | `openMicrophoneSettings` action. | Pages call stores, not services. |
| `LiveMeterControl.tsx` | `'blocked'` message with "Open settings" (`live-open-settings-button`) and "Try again". The "denied" message now fits both platforms; it still starts with "Allow microphone access". | AF-MIC-001/002. |
| `app/(app)/index.tsx` | Passes `onOpenSettings`. | Layout only. |

## Story_003: Leave the app while measuring

| File | Change | Why |
|---|---|---|
| `src/services/microphoneService.ts` | AppState listener: pause polling and recorder in the background, resume when active. Removed on stop. | OQ-003. Without it, Android keeps the timer running for a while and the app gets silence, which would count as quiet time. Deviation from the architecture ("no extra code"), updated in `architecture.md`. |

## Found on the phone (first try) and fixed

| Problem | Cause | Fix |
|---|---|---|
| Crash `AudioRecorder.record ... IllegalStateException` right after allowing the microphone | expo-audio already pauses/resumes the recorder itself when the app goes to the background and back. The permission dialog counts as that; our AppState handler then started the recorder a second time. | The service only pauses/resumes its polling; the recorder is left to expo-audio. |
| Meter stuck on the skeleton, session 0 dB and "too short" | The Android recorder reads `isMeteringEnabled` only when it is created; it was passed later to `prepareToRecordAsync`, so `metering` was always empty and no reading was sent. | Options (Android preset, flattened like `useAudioRecorder` does) passed to the constructor. |
| After leaving the app (even briefly) the value froze and nothing more was counted; sessions "too short" | expo-audio pauses the recorder in the background, but on return only resumes it when the ringer is on normal (`shouldPlayInSilentMode()` early return in its foreground handler). On silent/vibrate the recorder stayed paused, so `metering` was empty. | `playsInSilentMode: true` in the audio mode; EarGuard plays no sound, so no other effect. |

The extra "nearby devices" permission on first start comes from `expo-dev-client` (finding the dev server on the network). It is not in the `preview` `.apk`.

## Technical decisions and assumptions

- The recorder is created with `new AudioModule.AudioRecorder({})` (public export), as `useAudioRecorder` does internally. Recorded in ADR002.
- Low-quality preset (AMR-NB, `.3gp`): only the level is used, so the smallest file is enough.
- Errors while stopping/deleting are ignored on purpose (commented): the user already stopped; at worst a small file stays in the cache, which Android clears.
- `openAppSettings` is never called on the web (`'blocked'` only comes from the native service).

## Verification

- Typecheck: pass.
- Web build: pass.
- Cypress: 22/22 pass (meter spec rerun after adding the note check: 5/5).
- Phone: development build `875cea6c-145a-4096-ae4e-0d3744a897c5`, after the three fixes below (all JavaScript, no new build needed).

### Manual checklist for the phone

| # | Check | Story | Result |
|---|---|---|---|
| 1 | First "Measure live": Android permission prompt; note visible under the button | 001 | Pass |
| 2 | Allow: value within 2 s, updates several times per second | 001 | Pass (after fix) |
| 3 | Clap / music near the phone: value rises; quiet room: drops | 001 | Pass |
| 4 | Stop after > 10 s: summary shown, saved, in History | 001 | Pass |
| 5 | After stop: mic indicator (green dot) gone | 001 | Not checked separately |
| 6 | Refuse once: "Microphone blocked" + Try again, demo mode | 002 | Pass |
| 7 | Refuse again ("don't ask again"): settings message + Open settings opens EarGuard's app info | 002 | Pass: Android shows no prompt anymore (expected), Open settings opens app info |
| 8 | Allow in settings, back, Try again: measuring starts | 002 | Pass |
| 9 | Measure, home button ~1 min, back: same session continues, duration grew only a few seconds | 003 | Pass (after fix): values move again ~1 s after returning, session saves |
| 10 | While in the background: mic indicator off | 003 | Pass |

## Known limits

- Pressing "Try again" on a microphone message makes the page jump to the top: while the permission is checked (`requesting`) the card is briefly replaced by the smaller start button. Cosmetic; fixing it needs the store to keep the last error during a retry. Left for later.

- dB values are uncalibrated estimates, as on the web.
- No measuring in the background yet (`background-measuring`).
