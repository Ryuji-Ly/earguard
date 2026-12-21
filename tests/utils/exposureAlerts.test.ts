import { describe, expect, it } from '@jest/globals';
import { addReading, startTally } from '@/utils/exposure';
import { checkForAlert, getAlertContent, startAlertTracker } from '@/utils/exposureAlerts';
import type { ExposureAlert } from '@/types/ExposureAlert';

interface Stretch {
  db: number;
  seconds: number;
}

interface GivenAlert {
  alert: ExposureAlert;
  // In whole seconds of measuring.
  at: number;
}

// Plays stretches of constant sound as readings (4 per second, like the app) and lists the alerts.
function alertsFor(...stretches: Stretch[]): GivenAlert[] {
  return alertsWithEarlierDose(0, ...stretches);
}

// Same, with dose already used by earlier sessions of the last 24 hours (daily-dose Story_002).
function alertsWithEarlierDose(earlierDosePercent: number, ...stretches: Stretch[]): GivenAlert[] {
  let tally = startTally(new Date(0));
  let tracker = startAlertTracker();
  const given: GivenAlert[] = [];
  for (const { db, seconds } of stretches) {
    for (let reading = 0; reading < seconds * 4; reading++) {
      tally = addReading(tally, db, 0.25);
      const check = checkForAlert(tracker, tally, earlierDosePercent);
      tracker = check.tracker;
      if (check.alert !== undefined) {
        given.push({ alert: check.alert, at: Math.round(tally.totalSeconds) });
      }
    }
  }
  return given;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;

describe('earplug warning', () => {
  it('is given after 30 seconds at 94 dB', () => {
    expect(alertsFor({ db: 94, seconds: 30 })).toEqual([{ alert: 'earplugs', at: 30 }]);
  });

  it('is not given before 30 seconds have passed', () => {
    expect(alertsFor({ db: 94, seconds: 29 })).toEqual([]);
  });

  it('is not given at 93 dB', () => {
    expect(alertsFor({ db: 93, seconds: 10 * MINUTE })).toEqual([]);
  });

  it('is not given for a short loud moment', () => {
    expect(alertsFor({ db: 60, seconds: 10 }, { db: 99, seconds: 2 }, { db: 60, seconds: MINUTE })).toEqual([]);
  });

  it('is given when the sound moves around the limit but is loud enough on average', () => {
    const song = Array.from({ length: 15 }, () => [{ db: 90, seconds: 1 }, { db: 97, seconds: 1 }]).flat();

    expect(alertsFor(...song)).toEqual([{ alert: 'earplugs', at: 30 }]);
  });

  it('is given when it gets loud after a long quiet time', () => {
    expect(alertsFor({ db: 60, seconds: 2 * HOUR }, { db: 97, seconds: 30 })).toEqual([
      { alert: 'earplugs', at: 2 * HOUR + 30 },
    ]);
  });

  it('is not repeated within the hour when it gets quiet and loud again', () => {
    expect(
      alertsFor({ db: 95, seconds: MINUTE }, { db: 60, seconds: 10 * MINUTE }, { db: 95, seconds: 5 * MINUTE }),
    ).toEqual([{ alert: 'earplugs', at: 30 }]);
  });

  it('is repeated when it is loud again after an hour', () => {
    expect(alertsFor({ db: 95, seconds: 30 }, { db: 60, seconds: HOUR }, { db: 95, seconds: MINUTE })).toEqual([
      { alert: 'earplugs', at: 30 },
      { alert: 'earplugs', at: HOUR + MINUTE },
    ]);
  });

  it('is not repeated after an hour when it is quiet', () => {
    expect(alertsFor({ db: 95, seconds: 30 }, { db: 60, seconds: 3 * HOUR })).toHaveLength(1);
  });
});

describe('break reminder', () => {
  it('is given when the daily dose is used up, and not before', () => {
    // 88 dB is safe for 4 hours, and too quiet for the earplug warning.
    expect(alertsFor({ db: 88, seconds: 4 * HOUR - MINUTE })).toEqual([]);

    const [first, ...others] = alertsFor({ db: 88, seconds: 4 * HOUR + MINUTE });
    expect(first?.alert).toBe('break');
    expect(Math.abs((first?.at ?? 0) - 4 * HOUR)).toBeLessThanOrEqual(30);
    expect(others).toEqual([]);
  });

  it('is never given below 85 dB, where there is no daily limit', () => {
    expect(alertsFor({ db: 84, seconds: 12 * HOUR })).toEqual([]);
  });

  it('is not repeated when the dose stops rising', () => {
    const alerts = alertsFor({ db: 97, seconds: 31 * MINUTE }, { db: 70, seconds: 5 * HOUR });

    expect(alerts.map(({ alert }) => alert)).toEqual(['earplugs', 'break']);
  });
});

describe('both warnings together', () => {
  it('a loud evening gives two first warnings and then one per hour', () => {
    const alerts = alertsFor({ db: 97, seconds: 4 * HOUR });

    // At 97 dB the dose is used up after half an hour; from then on only breaks are advised.
    expect(alerts.map(({ alert }) => alert)).toEqual(['earplugs', 'break', 'break', 'break', 'break']);
    const gaps = alerts.slice(2).map(({ at }, index) => at - (alerts[index + 1]?.at ?? 0));
    expect(gaps).toEqual([HOUR, HOUR, HOUR]);
  });

  it('still gives the first earplug warning when it gets loud after the break reminder', () => {
    const alerts = alertsFor({ db: 88, seconds: 4 * HOUR + MINUTE }, { db: 97, seconds: MINUTE });

    expect(alerts.map(({ alert }) => alert)).toEqual(['break', 'earplugs']);
  });

  it('gives one at a time, the break reminder first', () => {
    const loudBlock = { ...startTally(new Date(0)), totalSeconds: 30, energySum: 30 * Math.pow(10, 9.7), doseFraction: 1 };

    const first = checkForAlert(startAlertTracker(), loudBlock, 0);

    expect(first.alert).toBe('break');
  });
});

describe('break reminder on the total of the last 24 hours (daily-dose Story_002)', () => {
  it('comes once earlier sessions and this one reach 100% together', () => {
    // 90% earlier; at 97 dB the last 10% takes 3 minutes.
    const alerts = alertsWithEarlierDose(90, { db: 97, seconds: 5 * MINUTE });

    expect(alerts.map(({ alert }) => alert)).toEqual(['earplugs', 'break']);
    expect(alerts[1]?.at).toBe(3 * MINUTE + 30);
  });

  it('does not come while the total stays under 100%', () => {
    const alerts = alertsWithEarlierDose(80, { db: 97, seconds: 5 * MINUTE });

    expect(alerts.map(({ alert }) => alert)).toEqual(['earplugs']);
  });

  it('comes at the first check when the dose was already used up and it is loud', () => {
    const alerts = alertsWithEarlierDose(120, { db: 90, seconds: MINUTE });

    expect(alerts).toEqual([{ alert: 'break', at: 30 }]);
  });

  it('does not come when the dose was used up but this measurement adds none (quiet)', () => {
    const alerts = alertsWithEarlierDose(120, { db: 75, seconds: 10 * MINUTE });

    expect(alerts).toEqual([]);
  });
});

it('does not change the tracker it was given', () => {
  const tracker = startAlertTracker();

  checkForAlert(tracker, { ...startTally(new Date(0)), totalSeconds: 30, energySum: 30 * Math.pow(10, 9.7) }, 0);

  expect(tracker).toEqual(startAlertTracker());
});

it('has a text for both alerts', () => {
  expect(getAlertContent('earplugs').title).toBe('Put your earplugs in');
  expect(getAlertContent('break').title).toBe('Take a break');
});
