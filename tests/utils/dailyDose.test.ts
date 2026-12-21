import { describe, expect, it } from '@jest/globals';
import { doseInLast24Hours, getDoseAdvice } from '@/utils/dailyDose';
import type { MeasurementSession } from '@/types/MeasurementSession';

const NOW = new Date('2026-12-21T02:00:00Z');
const HOUR = 60 * 60 * 1000;

const sessionAt = (id: string, hoursAgo: number, dosePercent: number): MeasurementSession => ({
  id,
  startedAt: new Date(NOW.getTime() - hoursAgo * HOUR).toISOString(),
  durationSeconds: 3600,
  averageDb: 95,
  peakDb: 104,
  dosePercent,
});

describe('doseInLast24Hours (BR-DAY-001..003)', () => {
  it('adds up the sessions of the last 24 hours, also across midnight', () => {
    const sessions = [sessionAt('act-1', 5, 30), sessionAt('act-2', 3, 25.5), sessionAt('act-3', 1, 40)];

    expect(doseInLast24Hours(sessions, NOW)).toBe(95.5);
  });

  it('leaves out sessions that started 24 hours ago or earlier', () => {
    const sessions = [sessionAt('yesterday', 24, 80), sessionAt('older', 30, 50), sessionAt('recent', 23.9, 10)];

    expect(doseInLast24Hours(sessions, NOW)).toBe(10);
  });

  it('leaves out sessions with a start in the future (wrong phone clock)', () => {
    expect(doseInLast24Hours([sessionAt('future', -1, 50)], NOW)).toBe(0);
  });

  it('counts a session that is in the list twice once', () => {
    const session = sessionAt('both', 2, 40);

    expect(doseInLast24Hours([session, session], NOW)).toBe(40);
  });

  it('is 0 without sessions', () => {
    expect(doseInLast24Hours([], NOW)).toBe(0);
  });
});

describe('getDoseAdvice (BR-DAY-004)', () => {
  it.each([
    [0, 'low', 'Plenty left'],
    [49.9, 'low', 'Plenty left'],
    [50, 'high', 'More than half'],
    [99.9, 'high', 'More than half'],
    [100, 'over', 'Used up'],
    [250, 'over', 'Used up'],
  ])('%s%% gives %s', (dose, level, start) => {
    const advice = getDoseAdvice(dose);

    expect(advice.level).toBe(level);
    expect(advice.message.startsWith(start)).toBe(true);
  });
});
