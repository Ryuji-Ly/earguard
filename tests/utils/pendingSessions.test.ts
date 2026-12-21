import { describe, expect, it } from '@jest/globals';
import { buildHistory, readPendingSessions } from '@/utils/pendingSessions';
import type { MeasurementSession } from '@/types/MeasurementSession';

const session = (id: string, startedAt: string): MeasurementSession => ({
  id,
  startedAt,
  durationSeconds: 600,
  averageDb: 92,
  peakDb: 101,
  dosePercent: 12.5,
});

describe('readPendingSessions', () => {
  it('keeps valid stored sessions in order', () => {
    const stored = [session('a', '2026-12-20T20:00:00Z'), session('b', '2026-12-20T21:00:00Z')];

    expect(readPendingSessions(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
  });

  it.each([undefined, null, 'text', 42, { id: 'a' }])('gives an empty list for %j', (saved) => {
    expect(readPendingSessions(saved)).toEqual([]);
  });

  it('skips damaged entries and keeps the others', () => {
    const good = session('good', '2026-12-20T20:00:00Z');
    const stored = [
      good,
      { ...good, id: 7 },
      { ...good, startedAt: 'not a date' },
      { ...good, dosePercent: '12' },
      null,
    ];

    expect(readPendingSessions(stored)).toEqual([good]);
  });
});

describe('buildHistory', () => {
  it('puts uploaded and waiting sessions together, newest first, marked', () => {
    const uploadedOld = session('old', '2026-12-18T20:00:00Z');
    const uploadedNew = session('new', '2026-12-20T20:00:00Z');
    const waiting = session('wait', '2026-12-19T20:00:00Z');

    expect(buildHistory([uploadedNew, uploadedOld], [waiting])).toEqual([
      { session: uploadedNew, waiting: false },
      { session: waiting, waiting: true },
      { session: uploadedOld, waiting: false },
    ]);
  });

  it('shows a session that is in both lists once, as uploaded', () => {
    const both = session('both', '2026-12-20T20:00:00Z');

    expect(buildHistory([both], [both])).toEqual([{ session: both, waiting: false }]);
  });

  it('gives an empty list when there is nothing', () => {
    expect(buildHistory([], [])).toEqual([]);
  });
});
