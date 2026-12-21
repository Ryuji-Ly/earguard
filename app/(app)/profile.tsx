import { router } from 'expo-router';
import { useAuthStore } from '@/state/useAuthStore';
import { useMeterStore } from '@/state/useMeterStore';
import { useSessionsStore } from '@/state/useSessionsStore';
import { useSettingsStore } from '@/state/useSettingsStore';
import { Screen } from '@/components/primitives/Screen';
import { Stack } from '@/components/primitives/Stack';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StyledButton } from '@/components/StyledButton';
import { DisplayNameForm } from '@/components/profile/DisplayNameForm';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { WarningSettingsCard } from '@/components/profile/WarningSettingsCard';

// Profile and settings in one place (settings-profile): name, warnings, log out.
export default function ProfileScreen() {
  const { user, logout, updateName } = useAuthStore();
  const stopLive = useMeterStore((state) => state.stopLive);
  const resetSessions = useSessionsStore((state) => state.reset);
  const { warnings, phoneNotificationsAvailable, setNotifications, setVibration } = useSettingsStore();

  const handleLogout = async () => {
    // Stop the microphone and save a running session while still logged in.
    await stopLive();
    await logout();
    // Forget this user's history, so the next person to log in doesn't see it.
    resetSessions();
    router.replace('/login');
  };

  return (
    <Screen padding="lg" testID="profile-screen">
      <Stack gap="lg">
        <ScreenHeader title="Profile & settings" />
        {user !== undefined && (
          <Stack gap="lg">
            <ProfileCard name={user.name} email={user.email} />
            <DisplayNameForm currentName={user.name} onSave={updateName} />
          </Stack>
        )}
        <WarningSettingsCard
          settings={warnings}
          phoneNotificationsAvailable={phoneNotificationsAvailable}
          onNotificationsChange={(on) => void setNotifications(on)}
          onVibrationChange={(on) => void setVibration(on)}
        />
        <StyledButton label="Log out" onPress={handleLogout} variant="secondary" testID="logout-button" />
      </Stack>
    </Screen>
  );
}
