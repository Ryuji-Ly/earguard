# Architecture: EarGuard

Living document for the native stage. Updated per work item.

| Work item | Status |
|---|---|
| `android-baseline` | Done (2026-12-17), ADR001 accepted. |
| `native-microphone` | Done (2026-12-17), ADR002 accepted. |
| `background-measuring` | Done (2026-12-20), ADR003 accepted. |
| `exposure-notifications` | Built (2026-12-20), ADR004 and ADR005 accepted. Phone check open. |
| `settings-profile` | Built (2026-12-20), ADR006 accepted. Phone check open. |
| `offline-sessions` | Built (2026-12-21), ADR007 accepted. Phone check open. |
| `daily-dose` | Built (2026-12-21), no new ADR. Phone check open. |

## 1. Baseline (as built for the PWA)

One Expo codebase, two targets: the web build (PWA on Vercel) and the Android app (`.apk` via EAS). Supabase (EU) for auth and sessions.

Layers inside the app, from the outside in:

```text
app/ (pages: layout only)
  → src/components/ (UI, props only)
  → src/state/ (Zustand stores: auth, meter, sessions, tips)
  → src/services/ (all I/O: Supabase, microphone, device)
  → src/utils/ (pure rules: exposure, dose, formatting)
```

- Pages and components never call services. Stores call services; services never import stores.
- Platform differences live only in services, using file suffixes (`x.web.ts` for the browser, `x.ts` for native). Both files export the same functions and types.
- Business rules (levels, safe time, dose, Leq) are pure functions in `src/utils/`, shared by both platforms.

Diagram: [c4-container.drawio](c4-container.drawio).

## 2. Technology decisions

| Topic | Decision | ADR |
|---|---|---|
| Expo SDK | Upgrade 52 → current (58) in `android-baseline` (accepted) | [ADR001](ADR001-upgrade-expo-sdk.md) |
| Native microphone | `expo-audio` recorder with metering, polled ~4×/s | [ADR002](ADR002-native-metering-with-expo-audio.md) |
| Background measuring | Levels from the `expo-audio` stream (native events); recorder in background mode holds the foreground service | [ADR003](ADR003-background-levels-from-audio-stream.md) |
| Warnings | Local notifications with `expo-notifications`, triggered by readings | [ADR004](ADR004-local-notifications-from-readings.md) |
| Tests for rules and Android code | Jest with `jest-expo/android`, next to Cypress | [ADR005](ADR005-jest-for-native-code.md) |
| Warning settings | On the device (AsyncStorage); vibration on/off through two notification channels | [ADR006](ADR006-warning-settings-on-device.md) |
| Saving without a connection | Waiting list per user on the phone first, then upload with an id made on the phone | [ADR007](ADR007-sessions-saved-on-phone-first.md) |
| `.apk` build | EAS cloud build, `preview` profile with `buildType: apk`; `development` profile for testing on the phone | project context |

## 3. Work item `android-baseline`

Goal: the existing app, unchanged in behaviour, built as an `.apk` and running on the phone.

### Impacted components

| Component | Change |
|---|---|
| `package.json` and lock file | Expo SDK 58 and matching versions (`npx expo install expo@latest --fix`). React 19, newer React Native and Expo Router come with it. |
| `app.json` | `android.package: com.ryujily.earguard`. Check plugins and options that changed between SDK 52 and 58. |
| `eas.json` | `preview` profile: Android `buildType: apk`. Drop the iOS simulator option (iOS is out of scope). |
| Source code | Only what the upgrade breaks (typecheck errors, changed APIs). No behaviour changes. |
| Storybook / Cypress | Keep working; versions only if the upgrade requires it. |

### Steps (order matters, each one ends green)

1. Upgrade the SDK; typecheck, web build and Cypress green. Web deploy still works.
2. Run the app on the phone in Expo Go (it supports the current SDK, and this work item adds no custom native code): all screens checked by hand.
3. Android config (`app.json`, `eas.json`), then the first EAS `preview` build; install the `.apk` and repeat the manual check without a laptop.

A development build (`--profile development`) is only needed from `native-microphone` on, when native audio code is added.

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-001 | The upgrade breaks the web build, tests or Storybook | Step 1 is on its own; CI must be green before step 2 |
| R-005 | Something works on web but not on Android (fonts, AsyncStorage, URL polyfill, layout) | Manual check of every screen in step 2; fix in services/components, not with platform checks in pages |
| R-004 | Running out of free EAS build minutes | One `preview` build at the end of the work item |

## 4. Work item `native-microphone`

### Impacted components

| Component | Change |
|---|---|
| `app.json` | `expo-audio` config plugin (microphone permission). |
| `src/services/microphoneService.ts` (native) | Real implementation: permission, recorder with metering, polling, file cleanup. Only file importing `expo-audio`. |
| `src/services/microphoneService.web.ts` | Uses the shared sound level rule instead of its own copy. Behaviour unchanged. |
| `src/utils/soundLevel.ts` (new) | Pure: dBFS → estimated dB (+100, clamp 30–130), smoothing. Used by both services. |
| `src/services/deviceSettingsService.ts` (new) | `openAppSettings()`: wraps `Linking.openSettings()`. |
| `src/types/Microphone.ts` | `MicrophoneError` gains `'blocked'` (denied, can't ask again). |
| `src/state/useMeterStore.ts` | No change expected (same service contract). Possibly an `openSettings` action. |
| `LiveMeterControl` | Message for `'blocked'` + "Open settings" button (testID). |

### Interfaces

The service contract stays as it is, so stores and UI don't depend on the platform:

```ts
isMicrophoneSupported(): boolean
startListening(onReading: (db: number) => void): Promise<StartListeningResult>
// StartListeningResult = { ok: true; session: { stop(): void } } | { ok: false; error: MicrophoneError }
// MicrophoneError = 'unsupported' | 'denied' | 'blocked' | 'unavailable'
```

On the web, `'blocked'` is never returned (browsers don't report it reliably); the existing `'denied'` message stays.

### Flow (native)

1. Store calls `startListening`.
2. Service asks permission (`requestRecordingPermissionsAsync`). Refused → `denied`, or `blocked` when `canAskAgain` is false.
3. Service prepares a recorder with metering on, starts it, and polls the status every 250 ms.
4. Each poll: `metering` (dBFS) → shared rule → `onReading(db)`. The store updates the tally as today.
5. `session.stop()`: stop recorder, stop polling, delete the cache file.
6. App in background: expo-audio pauses the recorder; the service pauses its polling (AppState listener) and resumes it when the app is active again. The tally counts at most 5 s per reading, so the time away adds at most 5 s (OQ-003). Replaced by `background-measuring` (section 5).

## 5. Work item `background-measuring`

### Impacted components

| Component | Change |
|---|---|
| `app.json` | `expo-audio` plugin: `enableBackgroundRecording: true` (foreground service type microphone, notification permission). New development build. |
| `src/utils/soundLevel.ts` | Gains `rootMeanSquare(samples)` (moved from the web service). |
| `src/services/microphoneService.web.ts` | Uses the shared `rootMeanSquare`. Behaviour unchanged. |
| `src/services/microphoneService.ts` | Recorder in background mode (`allowsBackgroundRecording`) only for the foreground service; levels from `AudioModule.AudioStream` buffer events; AppState pause removed; notification permission asked at start. |
| Stores, components, pages | No change (same service contract). |

### Flow (native)

1. Store calls `startListening`. Microphone permission as before; then notification permission (Android 13+, refusal is fine).
2. Audio mode with `allowsBackgroundRecording: true`; recorder prepared and started: expo-audio starts its foreground service with the "Recording audio" notification.
3. Audio stream started (16 kHz mono float). For every buffer event: RMS → dBFS → estimated dB; passed to `onReading` at most every 250 ms, smoothed.
4. Background / screen off: the foreground service keeps the microphone; stream events keep arriving (native events aren't paused like JS timers), so readings keep counting.
5. `session.stop()`: stream stopped and its listener removed, recorder stopped, released and its file deleted; the notification disappears.

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-006 | Stream gets silence in the background despite the recorder's service (two capture clients) | Cleared on the phone (2026-12-20): real audio arrives in the background |
| R-007 | Battery savers of some phone brands stop the service | Check 30 min screen-off on the student's phone (NFR-REL-001); document per-brand settings if needed |

## 6. Work item `exposure-notifications`

### Impacted components

| Component | Change |
|---|---|
| `src/utils/exposureAlerts.ts` (new) | Pure rule: tally in, at most one alert out (`earplugs` or `break`). |
| `src/state/useMeterStore.ts` | Runs the rule on every reading, keeps the active alert, calls the notification service. |
| `src/services/exposureNotificationService.ts` / `.web.ts` (new) | `showExposureNotification(alert)`: Android notification / nothing on the web. |
| `ExposureAlertCard` (new) | Shows the active alert on the Meter tab. |
| `app.json` | `expo-notifications` plugin. New Android build needed. |

### Flow

1. A reading arrives (foreground or background) and updates the tally.
2. Every 30 s of measuring the rule looks at the average level and the dose of the measurement.
3. If a warning is due: the store sets the active alert (card) and calls the service (notification).

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-008 | Never checked at real festival levels | Automated tests over the whole chain (ADR005); one look at a phone with loud sound close to the microphone |

## 7. Work item `settings-profile`

### Impacted components

| Component | Change |
|---|---|
| `src/utils/displayName.ts` (new) | Pure: `checkDisplayName(text)` trims and checks 1–40 characters (BR-SET-001). |
| `src/utils/warningSettings.ts` (new) | Pure: defaults, `readWarningSettings(unknown)` (damaged → defaults), `getNotificationStyle(settings)` (BR-SET-003/004). |
| `src/types/WarningSettings.ts` (new) | `WarningSettings`, `NotificationStyle`. |
| `src/services/authService.ts` | `updateDisplayName(name)`: Supabase `auth.updateUser` with `data.name`, same error translation as login. |
| `src/services/settingsService.ts` (new) | `loadWarningSettings()`, `saveWarningSettings()` with AsyncStorage. Only file that knows the storage key. |
| `src/services/exposureNotificationService.ts` / `.web.ts` | `showExposureNotification(alert, style)` picks the channel; `hasPhoneNotifications()` (true / false on web). |
| `src/state/useAuthStore.ts` | `updateName(name)`: updates `user` after a successful save. |
| `src/state/useSettingsStore.ts` (new) | Warning settings in memory, `load`, `setNotifications`, `setVibration`. |
| `src/state/useMeterStore.ts` | Reads the settings when a warning fires; no notification when the style is `'off'`. The card always shows. |
| `DisplayNameForm`, `SettingSwitch`, `WarningSettingsCard` (new, `src/components/profile/`) | The form and the switches. Draft text of the name field is local UI state inside the form. |
| `app/(app)/profile.tsx` | Title "Profile & settings"; composes the card, the form, the warning settings and Log out. |
| `app/_layout.tsx` | Loads the warning settings once at app start, also before login (they belong to the device). |

### Flow: a warning with the settings

1. A reading arrives; the alert rule (`exposure-notifications`) gives an alert.
2. The meter store sets the card and asks `getNotificationStyle(current settings)`.
3. `'off'`: nothing else. `'vibrate'` / `'noVibration'`: the service shows the notification on the matching channel.

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-009 | Cypress changing the demo account's real name | The name test intercepts the Supabase request and answers it itself (NFR-TEST-002) |
| R-010 | Settings not loaded yet when the first warning fires | The store starts with the defaults (both on), so a warning is never lost |

## 8. Work item `offline-sessions`

### Impacted components

| Component | Change |
|---|---|
| `src/utils/pendingSessions.ts` (new) | Pure: `readPendingSessions(unknown)` (keeps only valid sessions), `buildHistory(uploaded, waiting)` (one list, newest first, each marked waiting or not). |
| `src/services/pendingSessionService.ts` (new) | `loadPendingSessions(userId)`, `savePendingSessions(userId, sessions)` with AsyncStorage; never throw. |
| `src/services/sessionService.ts` | `newSessionId()` (`uuid.v4()` from `expo`); `saveSession(session)` sends the id, "already exists" (23505) counts as saved. |
| `src/state/useSessionsStore.ts` | `pendingSessions`; `recordSession` puts the session on the waiting list, then `uploadPending()`; `loadSessions` also uploads; `removeSession` handles waiting sessions locally. Save status `waiting` replaces `error`. |
| `app/(app)/_layout.tsx` | Starts `uploadPending()` once the user is logged in (app start, login). |
| `SessionSummaryCard`, `SessionList`, `SessionCard`, `app/(app)/history.tsx` | "Saved on this phone" + "Upload now"; "Waiting to upload" tag; waiting sessions shown when the history can't load. |

### Flow

1. Measuring stops → summary → id from `newSessionId()` → added to the waiting list (memory and phone storage).
2. `uploadPending()`: oldest first, `saveSession` each; success → off the waiting list, into the history; failure → stop, keep the rest.
3. Meter card: the session is in the history → "Session saved"; still waiting → "Saved on this phone".

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-011 | Two uploads at the same moment (History tab and after a measurement) | One upload at a time (flag in the store); a duplicate would be refused by Postgres anyway (23505) |
| R-012 | Waiting sessions uploaded under the wrong account | Stored per user id; the store only reads the logged-in user's list (BR-OFF-002) |

## 9. Work item `daily-dose`

No new ADR: the total is a sum over sessions the app already has in memory, so no new storage, query or dependency.

### Impacted components

| Component | Change |
|---|---|
| `src/utils/dailyDose.ts` (new) | Pure: `doseInLast24Hours(sessions, now)` (BR-DAY-001..003). `now` is passed in, so tests don't depend on the clock. |
| `src/utils/exposureAlerts.ts` | `checkForAlert(tracker, tally, earlierDosePercent)`: the break condition uses earlier + this measurement (BR-NTF-002 changed). |
| `src/state/useMeterStore.ts` | On each reading, works out the earlier dose from the sessions store (uploaded + waiting) and passes it to the rule. |
| `DailyDoseCard` (new, `src/components/meter/`) | "Last 24 hours": total, bar, advice in words, offline note. |
| `app/(app)/index.tsx` | Shows the card; loads the history once (cached, as on the History tab). |

### Why not in Supabase (a SQL sum)

It would need a connection, and sessions waiting on the phone would be missing. The newest 50 sessions are already loaded and cover 24 hours by far.

### Risks

| ID | Risk | Mitigation |
|---|---|---|
| R-013 | History not loaded yet when measuring starts | The total is worked out again on every reading, so sessions that load later are counted from then on |

## 10. Constraints for development

- Install with `npx expo install`. New dependencies (`expo-audio`, possibly `expo-file-system`) are expected; anything else needs a check first.
- Native code is not testable in Cypress. Rules and Android services are tested with Jest (ADR005); what Android itself does gets a written manual test on the phone.
- Web must stay green: typecheck, web build, Jest, Cypress.
- Codebase rules from the project context apply (testIDs, no `null`, no unexplained `as`, services only for I/O).

## 11. Security

- Microphone audio is never stored or sent. The recording file lives in the app cache only while measuring and is deleted on stop.
- `RECORD_AUDIO`; from `background-measuring` also `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE` and `POST_NOTIFICATIONS`. The microphone is only used in the background during a measurement the user started, with the ongoing notification.
- No new secrets. The Supabase publishable key in the `.apk` is public by design; RLS protects the data.

## 12. Risks and open technical questions

| ID | Risk / question | Mitigation |
|---|---|---|
| R-002 | `expo-audio` recorder only creatable through a hook from public API | Spike first in development; fallback documented in ADR002 |
| R-003 | Estimated values differ between phones, and the +100 dB offset was only compared at normal levels (2026-12-20: Android, PWA and a meter app very close). Since ADR003 Android uses RMS instead of peak, so it reads lower than in `native-microphone`. Too low means too long a safe time | Compare with the web meter and a reference meter on the same phone; adjust the offset if it is clearly off. The estimate also can't go above 100 dB: from about 95 dB it reads too low (simulated: real 106 dB shows 99), so the dose is too low as well |
| R-004 | Running out of free EAS build minutes | Rebuild the development build only when native code changes; JS changes reload without a rebuild |
| Q-001 | Separate work item for upgrading the SDK and getting the app onto Android? | Resolved: yes, `android-baseline`, done first |
