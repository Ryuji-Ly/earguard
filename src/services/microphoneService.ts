import { AppState, type AppStateStatus } from 'react-native';
import { AudioModule, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { File } from 'expo-file-system';
import type { MicrophoneError, StartListeningResult } from '@/types/Microphone';
import { estimateDbFromDbfs, READING_INTERVAL_MS, smoothDb } from '@/utils/soundLevel';

// Native version (Android). The web version lives in microphoneService.web.ts; both export
// the same functions, so stores and screens don't know which platform they run on.
// This is the only file that imports expo-audio (ADR002).

// The recorder needs a file to write to. Low quality keeps it small; it is deleted on stop
// and never uploaded (BR-MIC-005). Metering gives the current level in dBFS, which is all we use.
// The native recorder takes the Android options flattened into one object (as useAudioRecorder does),
// and only reads isMeteringEnabled when it is created.
const { android: ANDROID_PRESET, ios: _ios, web: _web, ...COMMON_PRESET } = RecordingPresets.LOW_QUALITY;
const RECORDING_OPTIONS = { ...COMMON_PRESET, ...ANDROID_PRESET, isMeteringEnabled: true };

type Recorder = InstanceType<typeof AudioModule.AudioRecorder>;

/** expo-audio supports recording on Android, so live measuring is always offered there. */
export function isMicrophoneSupported(): boolean {
  return true;
}

/**
 * Starts live measuring (native-microphone Story_001).
 *
 * Asks for the microphone permission, starts a recorder with metering and reads its level every
 * 250 ms, converted with the same rule as the web (`@/utils/soundLevel`). Calls `onReading` with
 * each smoothed estimate.
 *
 * Fails without holding the microphone: `denied` when the user refuses, `blocked` when Android
 * won't ask again (Story_002), `unavailable` when recording can't start (e.g. mic in use).
 */
export async function startListening(onReading: (db: number) => void): Promise<StartListeningResult> {
  const permissionError = await requestPermission();
  if (permissionError !== undefined) {
    return { ok: false, error: permissionError };
  }

  let recorder: Recorder;
  try {
    recorder = await startRecorder();
  } catch {
    return { ok: false, error: 'unavailable' };
  }

  const reader = createLevelReader(recorder, onReading);
  reader.resume();
  const appStateSubscription = AppState.addEventListener('change', (state) => pauseWhileAway(state, reader));

  return {
    ok: true,
    session: {
      stop: () => {
        appStateSubscription.remove();
        reader.pause();
        void stopRecorder(recorder);
      },
    },
  };
}

/**
 * Asks Android for the microphone permission. Returns the error to show, or undefined when granted.
 * `canAskAgain: false` means the user chose "don't ask again" (or refused twice): only the settings
 * app can grant it now, so it's reported as `blocked` instead of `denied` (Story_002, AF-MIC-002).
 */
async function requestPermission(): Promise<MicrophoneError | undefined> {
  const permission = await requestRecordingPermissionsAsync();
  if (permission.granted) {
    return undefined;
  }
  return permission.canAskAgain ? 'denied' : 'blocked';
}

/**
 * Creates and starts a recorder with metering. Throws when Android can't start recording
 * (e.g. another app or a call is using the microphone), which the caller reports as `unavailable`.
 */
async function startRecorder(): Promise<Recorder> {
  // playsInSilentMode works around expo-audio on Android: when the app returns from the background it
  // only resumes paused recorders if the phone isn't on silent/vibrate, unless this is on (Story_003).
  // EarGuard never plays sound, so it has no other effect.
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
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

interface LevelReader {
  resume: () => void;
  pause: () => void;
}

/**
 * Polls the recorder's level every 250 ms and passes the smoothed estimate to `onReading`.
 * Can be paused and resumed (Story_003) without losing the smoothing state.
 */
function createLevelReader(recorder: Recorder, onReading: (db: number) => void): LevelReader {
  let timer: ReturnType<typeof setInterval> | undefined;
  let smoothedDb: number | undefined;

  const readLevel = () => {
    const { metering } = recorder.getStatus();
    if (metering === undefined) {
      return;
    }
    smoothedDb = smoothDb(smoothedDb, estimateDbFromDbfs(metering));
    onReading(Math.round(smoothedDb));
  };

  return {
    resume: () => {
      if (timer === undefined) {
        timer = setInterval(readLevel, READING_INTERVAL_MS);
      }
    },
    pause: () => {
      clearInterval(timer);
      timer = undefined;
    },
  };
}

/**
 * Leaving the app while measuring (native-microphone Story_003, OQ-003): the session stays, but
 * readings pause until the app is back in the foreground. The recorder itself is paused and resumed
 * by expo-audio (no background recording allowed), which also turns off the microphone indicator;
 * pausing it here as well would start it twice and crash. The time away isn't counted because the
 * exposure tally counts at most 5 s per reading.
 */
function pauseWhileAway(state: AppStateStatus, reader: LevelReader): void {
  if (state === 'active') {
    reader.resume();
  } else if (state === 'background') {
    reader.pause();
  }
}

/**
 * Stops the recorder, frees it and deletes the recording file from the app's cache, so no audio
 * is kept (BR-MIC-004, BR-MIC-005). Errors are ignored on purpose: the user already stopped, and
 * the cache file is the only thing left (Android may clear it later anyway).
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
