import type { NotificationStyle, WarningSettings } from '@/types/WarningSettings';

// Both on: better a warning too many than one missing (settings-profile BR-SET-003).
export const DEFAULT_WARNING_SETTINGS: WarningSettings = { notifications: true, vibration: true };

/**
 * Turns whatever was found in storage into valid settings (settings-profile Story_002, AF-SET-006).
 * Nothing saved yet, damaged data or a missing field: that part falls back to its default.
 */
export function readWarningSettings(saved: unknown): WarningSettings {
  if (typeof saved !== 'object' || saved === null) {
    return DEFAULT_WARNING_SETTINGS;
  }
  // Read field by field: anything that isn't a true/false value is ignored.
  const notifications: unknown = Reflect.get(saved, 'notifications');
  const vibration: unknown = Reflect.get(saved, 'vibration');
  return {
    notifications: typeof notifications === 'boolean' ? notifications : DEFAULT_WARNING_SETTINGS.notifications,
    vibration: typeof vibration === 'boolean' ? vibration : DEFAULT_WARNING_SETTINGS.vibration,
  };
}

/**
 * What a warning does on the phone (settings-profile Story_002).
 * Vibration belongs to the notification, so without notifications there's no vibration either (BR-SET-004).
 */
export function getNotificationStyle(settings: WarningSettings): NotificationStyle {
  if (!settings.notifications) {
    return 'off';
  }
  return settings.vibration ? 'vibrate' : 'noVibration';
}
