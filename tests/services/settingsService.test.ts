import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadWarningSettings, saveWarningSettings } from '@/services/settingsService';

// AsyncStorage is the package's own in-memory stand-in (tests/setup.ts).

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('gives the defaults when nothing is saved yet', async () => {
  await expect(loadWarningSettings()).resolves.toEqual({ notifications: true, vibration: true });
});

it('reads back what was saved', async () => {
  await saveWarningSettings({ notifications: true, vibration: false });

  await expect(loadWarningSettings()).resolves.toEqual({ notifications: true, vibration: false });
});

it('gives the defaults when the saved data is damaged', async () => {
  await AsyncStorage.setItem('earguard.warning-settings', '{not json');

  await expect(loadWarningSettings()).resolves.toEqual({ notifications: true, vibration: true });
});

it('gives the defaults when the storage cannot be read', async () => {
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk error'));

  await expect(loadWarningSettings()).resolves.toEqual({ notifications: true, vibration: true });
});

it('does not throw when the storage cannot be written', async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));

  await expect(saveWarningSettings({ notifications: false, vibration: true })).resolves.toBeUndefined();
});
