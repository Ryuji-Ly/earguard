import type { ExposureAlert, ExposureAlertContent } from '@/types/ExposureAlert';
import { averageDb, type ExposureTally } from '@/utils/exposure';

// When to warn the user during a measurement (exposure-notifications, ADR004).
// Pure rules that run on every reading. They count in seconds of measuring (from the tally), so they
// don't need a timer: React Native pauses timers when the phone is in a pocket.

// Safe for one hour without earplugs (NIOSH). Deliberately lower than the "dangerous" level (100 dB):
// the estimate can't really reach 100, because the microphone clips (BR-NTF-001, analysis section 2).
const EARPLUGS_DB = 94;

// The level is averaged over this time, so a shout or a bump in a pocket doesn't cause a warning.
const CHECK_SECONDS = 30;

// After the first warning of each kind, at most one warning per hour of measuring (BR-NTF-003).
const REPEAT_SECONDS = 60 * 60;

// 1 = the full daily dose.
const FULL_DOSE = 1;

/** What to remember between readings to decide about the next alert. */
export interface AlertTracker {
  // Totals when the current 30 seconds started; the difference with now is what happened since.
  blockStart: Pick<ExposureTally, 'totalSeconds' | 'energySum' | 'doseFraction'>;
  // Kinds already given in this measurement.
  givenAlerts: readonly ExposureAlert[];
  // When the last alert was given, in seconds of measuring.
  lastAlertSeconds: number | undefined;
}

export interface AlertCheck {
  tracker: AlertTracker;
  // The alert to give now, if any.
  alert: ExposureAlert | undefined;
}

const alertContent: Record<ExposureAlert, ExposureAlertContent> = {
  earplugs: {
    title: 'Put your earplugs in',
    message: "It's very loud around you. Without earplugs this is safe for an hour at most.",
  },
  break: {
    title: 'Take a break',
    message: "You've used up your safe sound dose for a whole day. Go somewhere quieter, and wear earplugs if you stay.",
  },
};

/** The text of an alert, the same in the notification and on the Meter tab. */
export function getAlertContent(alert: ExposureAlert): ExposureAlertContent {
  return alertContent[alert];
}

/** A new measurement starts without any alerts given (BR-NTF-005). */
export function startAlertTracker(): AlertTracker {
  return {
    blockStart: { totalSeconds: 0, energySum: 0, doseFraction: 0 },
    givenAlerts: [],
    lastAlertSeconds: undefined,
  };
}

/**
 * Call with the updated tally after every reading. Decides once per 30 seconds of measuring and
 * returns at most one alert; the break reminder goes first (BR-NTF-004).
 * Returns a new tracker to pass in next time (Story_001, Story_002).
 *
 * `earlierDosePercent` is what earlier sessions of the last 24 hours used: the break reminder looks at
 * the total, but only while this measurement still adds dose (daily-dose Story_002, BR-NTF-002 changed).
 */
export function checkForAlert(tracker: AlertTracker, tally: ExposureTally, earlierDosePercent: number): AlertCheck {
  const blockSeconds = tally.totalSeconds - tracker.blockStart.totalSeconds;
  if (blockSeconds < CHECK_SECONDS) {
    return { tracker, alert: undefined };
  }

  const blockDb = averageDb(tally.energySum - tracker.blockStart.energySum, blockSeconds);
  const isDoseRising = tally.doseFraction > tracker.blockStart.doseFraction;
  const totalDose = earlierDosePercent / 100 + tally.doseFraction;

  let alert: ExposureAlert | undefined;
  if (totalDose >= FULL_DOSE && isDoseRising && mayGive(tracker, 'break', tally.totalSeconds)) {
    alert = 'break';
  } else if (blockDb >= EARPLUGS_DB && mayGive(tracker, 'earplugs', tally.totalSeconds)) {
    alert = 'earplugs';
  }

  const nextBlock = { ...tracker, blockStart: tally };
  return { tracker: alert === undefined ? nextBlock : rememberAlert(nextBlock, alert, tally.totalSeconds), alert };
}

/** The first alert of a kind is always allowed, a repeat only an hour after the last alert (BR-NTF-003). */
function mayGive(tracker: AlertTracker, alert: ExposureAlert, now: number): boolean {
  const isFirst = !tracker.givenAlerts.includes(alert);
  return isFirst || tracker.lastAlertSeconds === undefined || now - tracker.lastAlertSeconds >= REPEAT_SECONDS;
}

function rememberAlert(tracker: AlertTracker, alert: ExposureAlert, now: number): AlertTracker {
  const isFirst = !tracker.givenAlerts.includes(alert);
  return {
    ...tracker,
    givenAlerts: isFirst ? [...tracker.givenAlerts, alert] : tracker.givenAlerts,
    lastAlertSeconds: now,
  };
}
