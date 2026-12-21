import { Card } from '@/components/primitives/Card';
import { Divider } from '@/components/primitives/Divider';
import { Stack } from '@/components/primitives/Stack';
import { Text } from '@/components/primitives/Text';
import { SettingSwitch } from '@/components/profile/SettingSwitch';
import type { WarningSettings } from '@/types/WarningSettings';

interface WarningSettingsCardProps {
  settings: WarningSettings;
  // False in the PWA, which has no phone notifications.
  phoneNotificationsAvailable: boolean;
  onNotificationsChange: (on: boolean) => void;
  onVibrationChange: (on: boolean) => void;
}

/**
 * How warnings reach the user (settings-profile Story_002).
 * Vibration is greyed out while notifications are off, because it belongs to the notification
 * (BR-SET-004). The PWA gets a line of text instead of switches (AF-SET-005).
 */
export function WarningSettingsCard({
  settings,
  phoneNotificationsAvailable,
  onNotificationsChange,
  onVibrationChange,
}: WarningSettingsCardProps) {
  return (
    <Card testID="warning-settings">
      <Stack gap="md">
        <Text variant="heading" accessibilityRole="header">Warnings</Text>
        <Text variant="subtitle">
          Warnings to put in earplugs or take a break always show on the Meter tab.
        </Text>
        {phoneNotificationsAvailable ? (
          <Stack gap="sm">
            <SettingSwitch
              label="Phone notifications"
              description="Also warn with a notification, even when the screen is off."
              value={settings.notifications}
              onValueChange={onNotificationsChange}
              testID="setting-notifications"
            />
            <Divider />
            <SettingSwitch
              label="Vibration"
              description="Vibrate with the notification, so you feel it in a loud crowd."
              value={settings.vibration}
              onValueChange={onVibrationChange}
              disabled={!settings.notifications}
              testID="setting-vibration"
            />
          </Stack>
        ) : (
          <Text testID="warning-settings-web-note">
            Phone notifications are only available in the Android app.
          </Text>
        )}
      </Stack>
    </Card>
  );
}
