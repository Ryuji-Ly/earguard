import type { MicrophoneError, StartListeningResult } from '@/types/Microphone';
import { estimateDbFromDbfs, READING_INTERVAL_MS, smoothDb } from '@/utils/soundLevel';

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
    smoothedDb = smoothDb(smoothedDb, estimateDbFromDbfs(toDbfs(rootMeanSquare(samples))));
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

// Average "loudness" of the samples (-1..1) in this window.
function rootMeanSquare(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) {
    sum += sample * sample;
  }
  return Math.sqrt(sum / samples.length);
}

// Level relative to the loudest possible signal (dBFS). Silence gives -Infinity,
// which the shared rule turns into the lowest value on the meter.
function toDbfs(rms: number): number {
  return 20 * Math.log10(rms);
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
