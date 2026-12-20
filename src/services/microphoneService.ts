import { PermissionsAndroid, Platform } from 'react-native';
import { AudioModule, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import type { AudioStreamBuffer } from 'expo-audio';
import { File } from 'expo-file-system';
import type { MicrophoneError, StartListeningResult } from '@/types/Microphone';
import { estimateDbFromDbfs, READING_INTERVAL_MS, rmsToDbfs, smoothDb } from '@/utils/soundLevel';

// Native version (Android). The web version lives in microphoneService.web.ts; both export
// the same functions, so stores and screens don't know which platform they run on.
// This is the only file that imports expo-audio (ADR002, ADR003).
//
// Two expo-audio objects work together (ADR003):
// - the recorder runs in background mode, only to hold Android's foreground service: that keeps
//   the microphone available with the screen off and shows the "Recording audio" notification;
// - the audio stream delivers the samples. Its buffers arrive as native events, which keep coming in
//   the background, unlike JavaScript timers (React Native pauses those when the app is hidden).

// The recorder needs a file to write to. Low quality keeps it small; it is deleted on stop
// and never uploaded (BR-MIC-005, BR-BG-003). The native recorder takes the Android options
// flattened into one object, as useAudioRecorder does.
const { android: ANDROID_PRESET, ios: _ios, web: _web, ...COMMON_PRESET } = RecordingPresets.LOW_QUALITY;
const RECORDING_OPTIONS = { ...COMMON_PRESET, ...ANDROID_PRESET };

// 16 kHz mono is plenty for a loudness level and keeps the data crossing into JavaScript small.
const STREAM_OPTIONS = { sampleRate: 16000, channels: 1, encoding: 'float32' };

// Android asks for the notification permission from Android 13 (API level 33).
const NOTIFICATION_PERMISSION_API_LEVEL = 33;

type Recorder = InstanceType<typeof AudioModule.AudioRecorder>;

/** expo-audio supports recording on Android, so live measuring is always offered there. */
export function isMicrophoneSupported(): boolean {
  return true;
}

/**
 * Starts live measuring (native-microphone Story_001, background-measuring Story_001/002).
 *
 * Asks for the microphone permission and then the notification permission, starts the recorder
 * (foreground service) and the audio stream, and calls `onReading` with a smoothed estimate about
 * 4 times per second, also while the app is in the background.
 *
 * Calls `onEnded` when measuring ends without `session.stop()`: the user pressed "Stop" in Android's
 * notification, or the recorder failed. The caller should then stop the session (Story_003).
 *
 * Fails without holding the microphone: `denied` when the user refuses, `blocked` when Android
 * won't ask again (native-microphone Story_002), `unavailable` when recording can't start.
 */
export async function startListening(
  onReading: (db: number) => void,
  onEnded: () => void,
): Promise<StartListeningResult> {
  const permissionError = await requestPermission();
  if (permissionError !== undefined) {
    return { ok: false, error: permissionError };
  }
  await requestNotificationPermission();

  let recorder: Recorder;
  try {
    recorder = await startRecorder();
  } catch {
    return { ok: false, error: 'unavailable' };
  }

  const stream = new AudioModule.AudioStream(STREAM_OPTIONS);
  const levelWindow = createLevelWindow(onReading);
  const bufferSubscription = stream.addListener('audioStreamBuffer', (buffer) => levelWindow.add(buffer));
  try {
    await stream.start();
  } catch {
    bufferSubscription.remove();
    stream.release();
    await stopRecorder(recorder);
    return { ok: false, error: 'unavailable' };
  }

  // Without the recorder there's no foreground service, and Android gives the stream silence.
  const endSubscription = recorder.addListener('recordingStatusUpdate', (status) => {
    if (status.isFinished) {
      onEnded();
    }
  });

  return {
    ok: true,
    session: {
      stop: () => {
        // Removed first: stopping the recorder ourselves also sends the "finished" event.
        endSubscription.remove();
        bufferSubscription.remove();
        stream.stop();
        stream.release();
        void stopRecorder(recorder);
      },
    },
  };
}

/**
 * Asks Android for the microphone permission. Returns the error to show, or undefined when granted.
 * `canAskAgain: false` means the user chose "don't ask again" (or refused twice): only the settings
 * app can grant it now, so it's reported as `blocked` instead of `denied` (native-microphone Story_002).
 */
async function requestPermission(): Promise<MicrophoneError | undefined> {
  const permission = await requestRecordingPermissionsAsync();
  if (permission.granted) {
    return undefined;
  }
  return permission.canAskAgain ? 'denied' : 'blocked';
}

/**
 * Asks to show notifications (Android 13+), so the "Recording audio" notification is visible while
 * measuring (background-measuring Story_002, OQ-002). The answer doesn't matter for measuring:
 * the foreground service runs either way, Android only hides its notification (AF-BG-001).
 * Android shows the prompt only once; later calls return the stored answer.
 */
async function requestNotificationPermission(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < NOTIFICATION_PERMISSION_API_LEVEL) {
    return;
  }
  await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
}

/**
 * Creates and starts the recorder in background mode, which starts expo-audio's foreground service.
 * Must happen while the app is visible (Android rule), which is the case: the user pressed start.
 * Throws when Android can't start recording (e.g. a call uses the microphone).
 */
async function startRecorder(): Promise<Recorder> {
  // allowsBackgroundRecording: the recorder runs inside the foreground service (ADR003).
  // playsInSilentMode: works around expo-audio resuming paused recorders only when the phone isn't
  // on silent/vibrate (native-microphone Story_003). EarGuard never plays sound.
  await setAudioModeAsync({ allowsRecording: true, allowsBackgroundRecording: true, playsInSilentMode: true });
  // The public API only offers a recorder through a React hook (useAudioRecorder), but device access
  // belongs in services and must outlive the Meter page. The hook itself does exactly this:
  // create the module's recorder class and prepare it (ADR002, consequences).
  const recorder = new AudioModule.AudioRecorder(RECORDING_OPTIONS);
  try {
    await recorder.prepareToRecordAsync();
    recorder.record();
  } catch (error) {
    recorder.release();
    throw error;
  }
  return recorder;
}

interface LevelWindow {
  add: (buffer: AudioStreamBuffer) => void;
}

/**
 * Collects the samples of the stream's buffers and, every 250 ms, turns them into one reading:
 * RMS over the whole window → dBFS → estimated dB (shared rule) → smoothed → `onReading`.
 * Buffers don't line up with 250 ms, so the window adds up sums of squares instead of averaging
 * per buffer. Uses the buffers' own timestamps, so it works without timers (ADR003).
 */
function createLevelWindow(onReading: (db: number) => void): LevelWindow {
  let sumOfSquares = 0;
  let sampleCount = 0;
  let windowStart: number | undefined;
  let smoothedDb: number | undefined;

  return {
    add: (buffer) => {
      // Float32 encoding: each sample is a number between -1 and 1.
      const samples = new Float32Array(buffer.data);
      for (const sample of samples) {
        sumOfSquares += sample * sample;
      }
      sampleCount += samples.length;
      const now = Date.now();
      windowStart ??= now;
      if (now - windowStart < READING_INTERVAL_MS || sampleCount === 0) {
        return;
      }
      const rms = Math.sqrt(sumOfSquares / sampleCount);
      smoothedDb = smoothDb(smoothedDb, estimateDbFromDbfs(rmsToDbfs(rms)));
      onReading(Math.round(smoothedDb));
      sumOfSquares = 0;
      sampleCount = 0;
      windowStart = now;
    },
  };
}

/**
 * Stops the recorder, frees it and deletes the recording file from the app's cache, so no audio
 * is kept (BR-MIC-004, BR-MIC-005). Stopping also ends the foreground service and its notification.
 * Errors are ignored on purpose: the user already stopped, and the cache file is the only thing
 * left (Android may clear it later anyway).
 */
async function stopRecorder(recorder: Recorder): Promise<void> {
  try {
    await recorder.stop();
    const uri = recorder.uri;
    recorder.release();
    if (uri !== null) {
      deleteFile(uri);
    }
  } catch {
    // See above: nothing for the user to act on.
  }
}

function deleteFile(uri: string): void {
  const file = new File(uri);
  if (file.exists) {
    file.delete();
  }
}
