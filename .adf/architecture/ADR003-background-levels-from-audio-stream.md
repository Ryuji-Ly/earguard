# ADR003: Background levels from the expo-audio stream, kept alive by the recorder's foreground service

Status: Accepted (2026-12-17, recommendation accepted by the student). Supersedes the polling part of ADR002.

## Context

`background-measuring` must keep producing readings with the screen off. Two platform facts (checked in the installed sources):

1. **JavaScript timers stop in the background.** React Native's Android timer manager (`JavaTimerManager.onHostPause`) stops firing `setInterval`/`setTimeout` when the app leaves the foreground. ADR002 polls the recorder's level every 250 ms with `setInterval`, so no readings arrive in the background. Events sent from native code to JavaScript are still delivered.
2. **Android only gives the microphone to a background app that runs a foreground service of type `microphone`**, started while the app is visible. `expo-audio` has one: `enableBackgroundRecording` (config plugin) plus `allowsBackgroundRecording` (audio mode) makes the recorder run inside it, with an ongoing notification.

The recorder sends no level events; its level can only be asked for (`getStatus().metering`). The expo-audio **audio stream** (`AudioModule.AudioStream`) sends a native event with raw samples (PCM) for every buffer, from its own thread.

## Decision

- The **recorder** keeps running as today, now with `allowsBackgroundRecording: true`. Its only job is to hold the foreground service (and so the background microphone access and the notification). Its file is still deleted on stop.
- The **audio stream** provides the levels, in the foreground and in the background: for each buffer event the service computes the RMS of the samples, converts it to dBFS and then to the estimated dB with the shared rule (`src/utils/soundLevel.ts`). Readings are passed on at most every 250 ms (same rate as before and as the web).
- The RMS calculation moves to `src/utils/soundLevel.ts`; the web service uses the same function. Both platforms now compute the level the same way, from samples.
- The `AppState` pause from `native-microphone` Story_003 is removed: background readings count (BR-BG-001).
- The notification permission (Android 13+) is asked with React Native's `PermissionsAndroid` when measuring starts; refusing doesn't stop measuring.

## Alternatives considered

- **Keep polling with a timer kept alive by a headless JS task** (e.g. `react-native-background-actions`): a second foreground service and notification, an extra unmaintained-risk dependency, and timers still depend on that library.
- **Own native module** (Kotlin foreground service that measures and sends events): most control (own notification text), but native code the student must maintain and explain. Kept as the fallback if this decision fails on the phone.
- **Audio stream only, without the recorder**: no foreground service, so Android hands the stream silence in the background.

## Consequences

- Levels on Android are now RMS instead of the recorder's peak amplitude, so they read lower than in `native-microphone` and are calculated like the web. The shared offset still has to be compared with a real sound level (R-003).
- Two capture clients of the same app use the microphone at the same time (recorder + stream). Android lets clients of the same app capture together; this is checked on the phone first (spike, Story_001). If the stream receives silence in the background, the fallback above is needed.
- More data crosses into JavaScript than with metering (one buffer of samples per event). With 16 kHz mono that's about 16,000 numbers per second; RMS over that is cheap.
- The notification text is expo-audio's ("Recording audio", "Tap to return to app") (OQ-001).
- `enableBackgroundRecording` adds `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE` and `POST_NOTIFICATIONS` to the manifest; a new development build and `.apk` are needed.
