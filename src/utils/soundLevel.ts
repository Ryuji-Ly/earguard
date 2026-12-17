// Turning a raw microphone level into the estimated dB value shown on the meter.
// Pure rules, shared by the web service (Web Audio) and the native service (expo-audio),
// so both platforms show the same number for the same sound (native-microphone Story_001, ADR002).

// Phone microphones aren't calibrated: the platform only gives a level relative to the
// loudest signal the mic can record (dBFS, always <= 0). Adding a fixed offset turns that into
// a rough dB SPL estimate. It's an approximation, so the UI labels the value as an estimate.
const CALIBRATION_OFFSET_DB = 100;
const MIN_DB = 30;
const MAX_DB = 130;
// 0..1: how much each new measurement counts. Lower = smoother but slower to react.
const SMOOTHING = 0.3;

/** How often both microphone services produce a reading (about 4 per second). */
export const READING_INTERVAL_MS = 250;

/**
 * Converts a level in dBFS (-Infinity..0) to the estimated dB value, clamped to 30–130 dB.
 * Silence (-Infinity, or anything below the range) becomes 30 dB.
 */
export function estimateDbFromDbfs(dbfs: number): number {
  return Math.min(MAX_DB, Math.max(MIN_DB, dbfs + CALIBRATION_OFFSET_DB));
}

/**
 * Smooths readings so the meter doesn't jump with every short peak (exponential moving average).
 * The first reading (no previous value) is used as it is.
 */
export function smoothDb(previous: number | undefined, next: number): number {
  return previous === undefined ? next : previous + SMOOTHING * (next - previous);
}
