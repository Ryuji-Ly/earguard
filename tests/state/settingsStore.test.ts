import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSettingsStore } from '@/state/useSettingsStore';

// Real store, real service; AsyncStorage is the package's in-memory stand-in (tests/setup.ts).
// The notification library is only loaded here, not used: its native modules don't exist in Jest.
jest.mock('expo-notifications', () => ({}));

beforeEach(async () => {
  await AsyncStorage.clear();
  useSettingsStore.setState({ warnings: { notifications: true, vibration: true } });
});

it('starts with both settings on, before anything is loaded', () => {
  expect(useSettingsStore.getState().warnings).toEqual({ notifications: true, vibration: true });
});

it('knows the Android app has phone notifications', () => {
  expect(useSettingsStore.getState().phoneNotificationsAvailable).toBe(true);
});

it('applies a switch straight away', async () => {
  const saving = useSettingsStore.getState().setNotifications(false);

  expect(useSettingsStore.getState().warnings).toEqual({ notifications: false, vibration: true });
  await saving;
});

it('keeps the choices after the app restarts', async () => {
  await useSettingsStore.getState().setVibration(false);
  await useSettingsStore.getState().setNotifications(false);

  // A restart: memory back to the defaults, then loaded from storage like at app start.
  useSettingsStore.setState({ warnings: { notifications: true, vibration: true } });
  await useSettingsStore.getState().load();

  expect(useSettingsStore.getState().warnings).toEqual({ notifications: false, vibration: false });
});

it('changing one setting keeps the other', async () => {
  await useSettingsStore.getState().setVibration(false);

  await useSettingsStore.getState().setNotifications(false);
  await useSettingsStore.getState().setNotifications(true);

  expect(useSettingsStore.getState().warnings).toEqual({ notifications: true, vibration: false });
});
