// How the user wants to be warned (settings-profile Story_002). Stored on the device.
export interface WarningSettings {
  // Show warnings as a phone notification (the card on the Meter tab always shows).
  notifications: boolean;
  // Let that notification vibrate.
  vibration: boolean;
}

// What a warning does on the phone, worked out from the settings:
// - off: no notification
// - vibrate: notification with vibration
// - noVibration: notification without vibration (it still makes the phone's notification sound)
export type NotificationStyle = 'off' | 'vibrate' | 'noVibration';
