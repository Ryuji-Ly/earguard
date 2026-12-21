import type { MeasurementSession } from '@/types/MeasurementSession';

// One row in the History tab: an uploaded session, or one still waiting on the phone (offline-sessions).
export interface HistoryEntry {
  session: MeasurementSession;
  waiting: boolean;
}

/**
 * Turns whatever was found in the phone's storage into a list of sessions (offline-sessions Story_001).
 * Damaged data gives an empty list; a damaged entry is skipped, the others are kept.
 */
export function readPendingSessions(saved: unknown): MeasurementSession[] {
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved.filter(isMeasurementSession);
}

/**
 * The History tab's list: uploaded and waiting sessions together, newest first (offline-sessions Story_002).
 * A session that is in both (uploaded while the list was being built) is shown once, as uploaded.
 */
export function buildHistory(uploaded: MeasurementSession[], waiting: MeasurementSession[]): HistoryEntry[] {
  const uploadedIds = new Set(uploaded.map((session) => session.id));
  const entries = [
    ...uploaded.map((session) => ({ session, waiting: false })),
    ...waiting.filter((session) => !uploadedIds.has(session.id)).map((session) => ({ session, waiting: true })),
  ];
  return entries.sort((a, b) => Date.parse(b.session.startedAt) - Date.parse(a.session.startedAt));
}

// Checks every field, because stored data could come from an older app version or be damaged.
function isMeasurementSession(value: unknown): value is MeasurementSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const field = (name: keyof MeasurementSession): unknown => Reflect.get(value, name);
  const startedAt = field('startedAt');
  return (
    typeof field('id') === 'string' &&
    typeof startedAt === 'string' &&
    !Number.isNaN(Date.parse(startedAt)) &&
    typeof field('durationSeconds') === 'number' &&
    typeof field('averageDb') === 'number' &&
    typeof field('peakDb') === 'number' &&
    typeof field('dosePercent') === 'number'
  );
}
