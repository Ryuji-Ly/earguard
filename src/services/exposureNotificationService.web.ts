import type { ExposureAlert } from '@/types/ExposureAlert';
import type { NotificationStyle } from '@/types/WarningSettings';

// Web version: no notification. The PWA only measures while it's open, and then the card on the
// Meter tab already shows the alert (exposure-notifications OQ-005).

/** The PWA has no phone notifications, so the settings screen hides their switches (settings-profile AF-SET-005). */
export function hasPhoneNotifications(): boolean {
  return false;
}

export async function showExposureNotification(_alert: ExposureAlert, _style: NotificationStyle): Promise<void> {}
