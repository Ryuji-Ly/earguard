# ADR001: Upgrade Expo SDK 52 to the current SDK before native work

Status: Accepted (student, 2026-12-07)

## Context

The app runs on Expo SDK 52 (from the course boilerplate). The current SDK is 58. The native stage needs microphone measuring on Android (`native-microphone`) and measuring with the screen off (`background-measuring`, a must-have).

What SDK 52 offers for the microphone (checked in the package sources):

- `expo-audio` 0.3.5 (the SDK 52 version, beta). Has metering, but the Android code computes `20 * ln(amplitude)` instead of `20 * log10(amplitude)`, so values are off by a factor of about 2.3. It has no background recording.
- `expo-av` 15. Has metering, but it is deprecated (replaced by `expo-audio`) and has no background recording either.

What the current SDK offers:

- `expo-audio` 58: correct metering (`log10`), a config plugin option `enableBackgroundRecording` that adds an Android foreground service with a "recording" notification, and `allowsBackgroundRecording` in the audio mode. That is exactly what `background-measuring` needs.

## Decision

Upgrade the whole app to the current Expo SDK (58) as a separate first step, before any native feature work. Upgrade with `npx expo install expo@latest --fix`, then fix what breaks, with the web build and the 22 Cypress tests as the safety net.

## Alternatives considered

- **Stay on SDK 52 with `expo-audio` 0.3.5 and correct the `ln` bug in our own code.** Works for the foreground meter, but background measuring would then need a third-party foreground-service library or our own native module. More risk, and more code to understand for the exam.
- **Stay on SDK 52 with `expo-av`.** Deprecated, and the same background problem.
- **Third-party audio library (e.g. `react-native-audio-api`).** Another vendor to wrap and learn, for something `expo-audio` covers once upgraded.

## Consequences

- One larger, purely technical change up front: React 19, a newer React Native and Expo Router. Some code or packages may need small changes (Storybook, Cypress setup, typed routes).
- The web PWA must keep working after the upgrade; CI checks that.
- The boilerplate's folder structure doesn't change; only versions do. The lecturer's starter will be on an older SDK than our app, so pulling later starter updates from `upstream` may need manual merging.
- All later native work uses the current Expo docs, which match the installed versions.
- Risk: the upgrade breaks something that isn't covered by tests. Mitigation: do it in one dedicated branch/commit series, run typecheck, web build, Cypress and a manual check on the phone.
