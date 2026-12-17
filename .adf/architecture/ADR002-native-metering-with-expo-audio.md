# ADR002: Native sound level from the expo-audio recorder's metering

Status: Accepted (2026-12-17, depends on ADR001)

## Context

`native-microphone` needs a live sound level on Android, about 4 times per second, with the same behaviour as the web meter (`microphoneService.web.ts`: Web Audio, RMS → dBFS → +100 dB estimate, smoothed). Audio must never be kept (BR-MIC-005). Later, `background-measuring` must keep measuring with the screen off.

`expo-audio` offers two ways to get at the microphone:

1. **Recorder with metering**: records to a file and reports the current level in dBFS (`metering`, -160..0) in its status.
2. **Audio stream** (`useAudioStream`): raw PCM samples, no file.

## Decision

Use the **recorder with metering**, polled about every 250 ms by `src/services/microphoneService.ts` (the native twin of the web service).

- The native service is the only file that imports `expo-audio` (adapter). It returns the same `StartListeningResult` and calls `onReading(db)` like the web service, so stores, components and pages don't change.
- The dBFS → estimated dB conversion (+100 offset, clamp 30–130) and the smoothing are the same rule on both platforms. They move from the web service into a shared pure module (e.g. `src/utils/soundLevel.ts`) that both services use, so the rule lives in one place.
- The recording file is written to the app's cache and deleted when measuring stops. It is never uploaded.
- Permission: `requestRecordingPermissionsAsync()` gives `granted` and `canAskAgain`. `denied` with `canAskAgain: false` becomes a new `MicrophoneError` value `'blocked'`, which shows the "turn it on in Settings" message and a button that opens the app's settings page (React Native `Linking.openSettings()`, behind a service function).

## Alternatives considered

- **Audio stream (PCM)**: no file at all, and the RMS maths could be shared with the web too. But far more data crosses into JavaScript (thousands of samples per second instead of one number), and it's only exposed as a React hook. Kept as a fallback if metering turns out unreliable on the test phone.
- **Hook-based recorder in a component** (`useAudioRecorder` in the Meter page): the public API is hook-first, but that would put device access in a component and stop measuring when the page unmounts. Not allowed by the codebase rules (device access only in services, measuring continues across tabs).

## Consequences

- The public `expo-audio` API creates recorders through a hook. Creating one from a service may need the module's recorder class directly; development must check this first in the installed version (spike) and document it with a comment if it uses a non-public entry point.
- Deleting the cache file may need `expo-file-system` (a new dependency, to be confirmed in development).
- Metering values from phone microphones are uncalibrated, as on the web. The +100 offset may give different results per phone; calibration stays out of scope.
- The same recorder approach is used later with `enableBackgroundRecording` for `background-measuring`.

## Outcome in development (2026-12-17)

- The recorder is created with `new AudioModule.AudioRecorder({})` and prepared with `prepareToRecordAsync(...)`. `AudioModule` is a public export of `expo-audio`; this is what `useAudioRecorder` does internally.
- The cache file is deleted with `expo-file-system` (`new File(uri).delete()`), added as a dependency.
