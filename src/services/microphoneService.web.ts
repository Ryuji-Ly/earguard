import type { MicrophoneError, StartListeningResult } from '@/types/Microphone';
import { estimateDbFromDbfs, READING_INTERVAL_MS, rmsToDbfs, rootMeanSquare, smoothDb } from '@/utils/soundLevel';

// Web version, picked automatically by the bundler on web because of the `.web.ts` suffix.
// Native builds get microphoneService.ts instead, so these browser APIs never reach native code.

export function isMicrophoneSupported(): boolean {
  // getUserMedia only exists on secure pages (HTTPS or localhost).
  return (
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices !== undefined &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof AudioContext !== 'undefined'
  );
}

// The native version also takes an `onEnded` callback (for Android's notification); browsers have no such button.
export async function startListening(onReading: (db: number) => void): Promise<StartListeningResult> {
  if (!isMicrophoneSupported()) {
    return { ok: false, error: 'unsupported' };
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Turn off the browser's voice processing: it would "even out" loud sounds,
      // which is exactly what we want to measure.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    return { ok: false, error: toMicrophoneError(error) };
  }

  const context = new AudioContext();
  // iOS starts audio contexts suspended; this works because start is called from a button press.
  await context.resume();

  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);

  const samples = new Float32Array(analyser.fftSize);
  let smoothedDb: number | undefined;

  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    smoothedDb = smoothDb(smoothedDb, estimateDbFromDbfs(rmsToDbfs(rootMeanSquare(samples))));
    onReading(Math.round(smoothedDb));
  }, READING_INTERVAL_MS);

  return {
    ok: true,
    session: {
      stop: () => {
        clearInterval(timer);
        source.disconnect();
        // Stopping the tracks turns off the browser's "microphone in use" indicator.
        stream.getTracks().forEach((track) => track.stop());
        void context.close();
      },
    },
  };
}

function toMicrophoneError(error: unknown): MicrophoneError {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'denied';
    }
    if (error.name === 'NotFoundError' || error.name === 'NotReadableError' || error.name === 'OverconstrainedError') {
      return 'unavailable';
    }
  }
  return 'unavailable';
}
