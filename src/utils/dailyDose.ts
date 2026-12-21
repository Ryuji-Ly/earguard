import type { MeasurementSession } from '@/types/MeasurementSession';
import { classifyDose, type DoseLevel } from '@/utils/exposure';

// A rolling window instead of a calendar day, so a festival night past midnight isn't split in two
// (daily-dose BR-DAY-001).
const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * The share of the daily dose used by sessions that started in the 24 hours before `now`, in percent
 * (daily-dose Story_001, Story_002). Session doses simply add up (BR-DAY-002). A session that is in the
 * list twice (uploaded and still waiting, at the moment of upload) counts once (BR-DAY-003).
 * `now` is passed in, so the result doesn't depend on the clock.
 */
export function doseInLast24Hours(sessions: MeasurementSession[], now: Date): number {
  const windowStart = now.getTime() - WINDOW_MS;
  const counted = new Set<string>();
  let total = 0;
  for (const session of sessions) {
    const startedAt = Date.parse(session.startedAt);
    if (counted.has(session.id) || startedAt <= windowStart || startedAt > now.getTime()) continue;
    counted.add(session.id);
    total += session.dosePercent;
  }
  return total;
}

export interface DoseAdvice {
  level: DoseLevel;
  message: string;
}

const adviceByLevel: Record<DoseLevel, string> = {
  low: 'Plenty left. Keep wearing earplugs near the stage.',
  high: 'More than half used. Take breaks somewhere quieter.',
  over: "Used up. Give your ears a rest: they don't recover while it's loud.",
};

/** Advice in words for a total, with the same limits as the session doses (BR-DAY-004). */
export function getDoseAdvice(dosePercent: number): DoseAdvice {
  const level = classifyDose(dosePercent);
  return { level, message: adviceByLevel[level] };
}
