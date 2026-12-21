import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPendingSessions, savePendingSessions } from '@/services/pendingSessionService';

// AsyncStorage is the package's own in-memory stand-in (tests/setup.ts).

const session = { id: 's1', startedAt: '2026-12-20T20:00:00Z', durationSeconds: 60, averageDb: 90, peakDb: 99, dosePercent: 1 };

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('gives an empty list when nothing is stored', async () => {
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);
});

it('reads back what was stored for the same user', async () => {
  await savePendingSessions('user-a', [session]);

  await expect(loadPendingSessions('user-a')).resolves.toEqual([session]);
});

it('keeps each user apart (BR-OFF-002)', async () => {
  await savePendingSessions('user-a', [session]);

  await expect(loadPendingSessions('user-b')).resolves.toEqual([]);
});

it('removes the stored list when it becomes empty', async () => {
  await savePendingSessions('user-a', [session]);

  await savePendingSessions('user-a', []);

  await expect(AsyncStorage.getAllKeys()).resolves.toEqual([]);
});

it('gives an empty list for damaged data or storage that cannot be read', async () => {
  await AsyncStorage.setItem('earguard.pending-sessions.user-a', '[{broken');
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);

  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk error'));
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);
});

it('does not throw when the storage cannot be written', async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));

  await expect(savePendingSessions('user-a', [session])).resolves.toBeUndefined();
});
