import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPendingSessions } from '@/services/pendingSessionService';
import { useAuthStore } from '@/state/useAuthStore';
import { useSessionsStore } from '@/state/useSessionsStore';
import type { MeasurementSession, NewMeasurementSession } from '@/types/MeasurementSession';

// offline-sessions: the real store and the real waiting-list service (with AsyncStorage's in-memory
// stand-in). Only Supabase is replaced, by a fake that can be switched on and off like a connection.

const mockServer = {
  online: true,
  stored: new Map<string, MeasurementSession>(),
  uploads: [] as string[], // ids, in the order they were sent
  failNextAnswer: false, // stores the session but the answer never arrives
};
let mockNextId = 0;

jest.mock('@/services/supabase', () => ({ supabase: {} }));
jest.mock('@/services/sessionService', () => ({
  newSessionId: () => `id-${++mockNextId}`,
  saveSession: async (session: MeasurementSession) => {
    mockServer.uploads.push(session.id);
    if (!mockServer.online) throw new Error("You're offline. Check your connection and try again.");
    if (mockServer.stored.has(session.id)) return; // "already exists" counts as saved (sessionService)
    mockServer.stored.set(session.id, session);
    if (mockServer.failNextAnswer) {
      mockServer.failNextAnswer = false;
      throw new Error("You're offline. Check your connection and try again.");
    }
  },
  getSessions: async () => {
    if (!mockServer.online) throw new Error("You're offline. Check your connection and try again.");
    return [...mockServer.stored.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },
  deleteSession: async (id: string) => {
    if (!mockServer.online) throw new Error("You're offline. Check your connection and try again.");
    mockServer.stored.delete(id);
  },
}));

const measurement = (startedAt: string): NewMeasurementSession => ({
  startedAt,
  durationSeconds: 600,
  averageDb: 92,
  peakDb: 101,
  dosePercent: 12.5,
});

const logInAs = (id: string) =>
  useAuthStore.setState({ user: { id, email: `${id}@earguard.app`, name: id }, isAuthenticated: true });

// What happens when the app is closed and opened again: memory is gone, the phone's storage stays.
const restartApp = () => useSessionsStore.getState().reset();

beforeEach(async () => {
  await AsyncStorage.clear();
  mockServer.online = true;
  mockServer.stored.clear();
  mockServer.uploads = [];
  mockServer.failNextAnswer = false;
  mockNextId = 0;
  restartApp();
  logInAs('user-a');
});

it('with a connection, the session is uploaded and nothing waits on the phone', async () => {
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  const { saveStatus, sessions, pendingSessions } = useSessionsStore.getState();
  expect(saveStatus).toBe('saved');
  expect(sessions.map((session) => session.id)).toEqual(['id-1']);
  expect(pendingSessions).toEqual([]);
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);
});

it('without a connection, the session is kept on the phone and marked waiting', async () => {
  mockServer.online = false;

  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  const { saveStatus, pendingSessions, uploadError } = useSessionsStore.getState();
  expect(saveStatus).toBe('waiting');
  expect(pendingSessions.map((session) => session.id)).toEqual(['id-1']);
  expect(uploadError).toContain("You're offline");
  await expect(loadPendingSessions('user-a')).resolves.toHaveLength(1);
});

it('a waiting session survives closing the app and uploads at the next start', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  restartApp();
  mockServer.online = true;
  await useSessionsStore.getState().uploadPending();

  expect([...mockServer.stored.keys()]).toEqual(['id-1']);
  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);
});

it('"Upload now" turns the Meter card from waiting into saved', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  mockServer.online = true;
  await useSessionsStore.getState().uploadPending();

  expect(useSessionsStore.getState().saveStatus).toBe('saved');
  expect(useSessionsStore.getState().uploadError).toBeUndefined();
});

it('uploads waiting sessions oldest first, with the next measurement', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T21:00:00Z'));

  mockServer.online = true;
  mockServer.uploads = [];
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T22:00:00Z'));

  expect(mockServer.uploads).toEqual(['id-1', 'id-2', 'id-3']);
  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
});

it('stops at the first failure and keeps the rest waiting (BR-OFF-003)', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T21:00:00Z'));
  mockServer.uploads = [];

  await useSessionsStore.getState().uploadPending();

  expect(mockServer.uploads).toEqual(['id-1']);
  expect(useSessionsStore.getState().pendingSessions.map((session) => session.id)).toEqual(['id-1', 'id-2']);
});

it('a lost answer does not create a second session: the retry uses the same id (AF-OFF-002)', async () => {
  mockServer.failNextAnswer = true;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  expect(useSessionsStore.getState().saveStatus).toBe('waiting');

  await useSessionsStore.getState().uploadPending();

  expect(mockServer.uploads).toEqual(['id-1', 'id-1']);
  expect(mockServer.stored.size).toBe(1);
  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
});

it('two uploads started together send each session once', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  mockServer.online = true;
  mockServer.uploads = [];

  await Promise.all([useSessionsStore.getState().uploadPending(), useSessionsStore.getState().loadSessions()]);

  expect(mockServer.uploads).toEqual(['id-1']);
});

it("another user on the same phone doesn't see or upload the first user's sessions (BR-OFF-002)", async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  restartApp();
  logInAs('user-b');
  mockServer.online = true;
  await useSessionsStore.getState().uploadPending();

  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
  expect(mockServer.stored.size).toBe(0);
  await expect(loadPendingSessions('user-a')).resolves.toHaveLength(1);
});

it('opening the History tab uploads first, so the fetched history contains the session', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  restartApp();

  mockServer.online = true;
  await useSessionsStore.getState().loadSessions();

  const { status, sessions, pendingSessions } = useSessionsStore.getState();
  expect(status).toBe('loaded');
  expect(sessions.map((session) => session.id)).toEqual(['id-1']);
  expect(pendingSessions).toEqual([]);
});

it('offline History tab still knows the waiting sessions (AF-OFF-005)', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));
  restartApp();

  await useSessionsStore.getState().loadSessions();

  const { status, pendingSessions } = useSessionsStore.getState();
  expect(status).toBe('error');
  expect(pendingSessions.map((session) => session.id)).toEqual(['id-1']);
});

it('deleting a waiting session removes it from the phone without a connection (AF-OFF-004)', async () => {
  mockServer.online = false;
  await useSessionsStore.getState().recordSession(measurement('2026-12-20T20:00:00Z'));

  await useSessionsStore.getState().removeSession('id-1');

  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
  expect(useSessionsStore.getState().deleteError).toBeUndefined();
  await expect(loadPendingSessions('user-a')).resolves.toEqual([]);
});

it('a session under 10 seconds is not kept (BR-OFF-004)', async () => {
  await useSessionsStore.getState().recordSession({ ...measurement('2026-12-20T20:00:00Z'), durationSeconds: 9 });

  expect(useSessionsStore.getState().saveStatus).toBe('tooShort');
  expect(mockServer.uploads).toEqual([]);
  expect(useSessionsStore.getState().pendingSessions).toEqual([]);
});
