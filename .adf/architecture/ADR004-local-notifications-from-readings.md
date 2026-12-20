# ADR004: Local notifications, triggered by sound readings

Status: Accepted (2026-12-20, recommended option)

## Context

`exposure-notifications` must warn the user while the phone is in a pocket. JavaScript timers stop in the background (ADR003); readings from the audio stream keep arriving. React Native has no API to show notifications. The notification of expo-audio has a fixed text.

## Decision

- The rule is a **pure function** (`src/utils/exposureAlerts.ts`) that the meter store calls with every reading. It looks at the running tally and answers: no alert, `earplugs` or `break`. It counts in seconds of measuring, not clock time, so it needs no timer or clock.
- **`expo-notifications`** shows the notification. Only `src/services/exposureNotificationService.ts` imports it. With a channel and no time in the trigger, Android shows the notification directly from native code, also in the background (checked in `ExpoSchedulingDelegate.kt` and `ExpoHandlingDelegate.kt`).
- The store also keeps the alert, so the Meter tab shows it as a card. On the web the service does nothing and the card is the warning.

## Alternatives considered

- **Schedule notifications ahead of time** ("in 15 minutes at this level"): Android would do the timing, but the level changes all the time, so it would need constant rescheduling.
- **Push notifications from a server**: needs a connection at the festival, and sends sound data off the phone.
- **Own native module**: no extra dependency, but native code to maintain.

## Consequences

- New native dependency: a new development build and `.apk` are needed. Without that build the app crashes or misses the module.
- The package also contains push support (Firebase) that EarGuard doesn't use. It adds the `RECEIVE_BOOT_COMPLETED` permission.
- When Android stops the app, warnings stop too, together with the measurement.
