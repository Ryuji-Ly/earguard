import { AndroidImportance, scheduleNotificationAsync, setNotificationChannelAsync } from 'expo-notifications';
import type { ExposureAlert } from '@/types/ExposureAlert';
import type { NotificationStyle } from '@/types/WarningSettings';
import { getAlertContent } from '@/utils/exposureAlerts';

// Native version (Android). The web version is exposureNotificationService.web.ts.
// This is the only file that imports expo-notifications (ADR004).

// Android groups notifications in channels; the user can change each channel in the phone's settings.
// Android keeps a channel's importance and vibration once it exists: to change them, use a new id.
// That's why "no vibration" is a channel of its own (ADR006).
const CHANNELS = {
  vibrate: {
    id: 'hearing-warnings',
    name: 'Hearing warnings',
    // Milliseconds: wait, buzz, pause, buzz. A sound alone isn't heard at a festival (INT-NTF-001).
    vibrationPattern: [0, 500, 250, 500],
    enableVibrate: true,
  },
  noVibration: {
    id: 'hearing-warnings-no-vibration',
    name: 'Hearing warnings (no vibration)',
    vibrationPattern: undefined,
    enableVibrate: false,
  },
};

/** The Android app can show phone notifications; the web version can't (settings-profile AF-SET-005). */
export function hasPhoneNotifications(): boolean {
  return true;
}

/**
 * Shows an exposure alert as an Android notification, also when the app is in the background
 * (exposure-notifications Story_001, Story_002).
 *
 * The style comes from the user's settings (settings-profile Story_002): 'off' shows nothing,
 * 'vibrate' and 'noVibration' pick the channel with or without vibration.
 *
 * The permission is asked when measuring starts (microphoneService); without it Android shows nothing.
 * Never throws: a notification that can't be shown must not disturb the measurement, and the
 * Meter tab shows the same alert as a card (AF-NTF-001, AF-NTF-002).
 */
export async function showExposureNotification(alert: ExposureAlert, style: NotificationStyle): Promise<void> {
  if (style === 'off') {
    return;
  }
  const channel = CHANNELS[style];
  const { title, message } = getAlertContent(alert);
  try {
    // Creating a channel that already exists does nothing, so there's no separate setup step.
    await setNotificationChannelAsync(channel.id, {
      name: channel.name,
      importance: AndroidImportance.HIGH,
      vibrationPattern: channel.vibrationPattern,
      enableVibrate: channel.enableVibrate,
    });
    await scheduleNotificationAsync({
      // One per kind: a repeated warning replaces the old one instead of piling up.
      identifier: alert,
      content: { title, body: message },
      // Only a channel and no time: Android shows it right away.
      trigger: { channelId: channel.id },
    });
  } catch {
    // See above: the card on the Meter tab is the fallback.
  }
}
