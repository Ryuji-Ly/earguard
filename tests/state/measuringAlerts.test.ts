import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { PermissionsAndroid } from 'react-native';
import { useMeterStore } from '@/state/useMeterStore';
import { useSessionsStore } from '@/state/useSessionsStore';
import { useSettingsStore } from '@/state/useSettingsStore';

// The whole chain as it runs on Android: sound from the microphone → real microphone service → real
// store and rules → real notification service → expo-notifications. Only the edges are fakes.

const mockMicrophone = {
  onBuffer: undefined as ((buffer: { data: ArrayBuffer }) => void) | undefined, // set by the fake stream
  onRecorderStatus: undefined as ((status: { isFinished: boolean }) => void) | undefined, // set by the fake recorder
};
interface NotificationRequest {
  identifier: string;
  trigger: { channelId: string };
}
const mockShow = jest.fn<(request: NotificationRequest) => Promise<string>>();

jest.mock('expo-audio', () => ({
  RecordingPresets: { LOW_QUALITY: { android: {}, ios: {}, web: {} } },
  requestRecordingPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
  setAudioModeAsync: async () => undefined,
  AudioModule: {
    AudioRecorder: class {
      uri = null;
      prepareToRecordAsync = async () => undefined;
      record = () => undefined;
      stop = async () => undefined;
      release = () => undefined;
      addListener = (_event: string, listener: (status: { isFinished: boolean }) => void) => {
        mockMicrophone.onRecorderStatus = listener;
        return { remove: () => { mockMicrophone.onRecorderStatus = undefined; } };
      };
    },
    AudioStream: class {
      start = async () => undefined;
      stop = () => undefined;
      release = () => undefined;
      addListener = (_event: string, listener: (buffer: { data: ArrayBuffer }) => void) => {
        mockMicrophone.onBuffer = listener;
        return { remove: () => { mockMicrophone.onBuffer = undefined; } };
      };
    },
  },
}));
jest.mock('expo-file-system', () => ({ File: class {} }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationChannelAsync: async () => undefined,
  scheduleNotificationAsync: (request: NotificationRequest) => mockShow(request),
}));
// Supabase isn't reached here (sessions are faked below), but the stores load its client.
jest.mock('@/services/supabase', () => ({ supabase: {} }));
jest.mock('@/services/sessionService', () => ({
  getSessions: async () => [],
  deleteSession: async () => undefined,
  newSessionId: () => 'session-id',
  saveSession: async () => undefined,
}));

const MINUTE = 60;

// Plays sound into the fake microphone. Only the clock moves: no timer ever fires, which is what
// happens on Android with the screen off.
async function play(db: number, seconds: number): Promise<void> {
  const amplitude = Math.pow(10, (db - 100) / 20);
  const data = new Float32Array(16).fill(amplitude).buffer;
  for (let buffer = 0; buffer < seconds * 4; buffer++) {
    jest.setSystemTime(Date.now() + 250);
    mockMicrophone.onBuffer?.({ data });
  }
  // Let the notification service finish its (asynchronous) calls.
  for (let turn = 0; turn < 10; turn++) {
    await Promise.resolve();
  }
}

const shownNotifications = () => mockShow.mock.calls.map(([request]) => request.identifier);
const usedChannels = () => mockShow.mock.calls.map(([request]) => request.trigger.channelId);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-20T20:00:00Z') });
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  mockShow.mockResolvedValue('id');
  useSettingsStore.setState({ warnings: { notifications: true, vibration: true } });
});

afterEach(async () => {
  await useMeterStore.getState().stopLive();
  useSessionsStore.getState().reset();
  jest.useRealTimers();
});

it('loud music gives one earplug notification and the same card in the app', async () => {
  await useMeterStore.getState().startLive();

  await play(97, 5 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs']);
  expect(useMeterStore.getState().activeAlert).toBe('earplugs');
});

it('normal sound gives no notification', async () => {
  await useMeterStore.getState().startLive();

  await play(75, 10 * MINUTE);

  expect(shownNotifications()).toEqual([]);
  expect(useMeterStore.getState().activeAlert).toBeUndefined();
});

it('a used-up dose gives the break notification after the earplug one', async () => {
  await useMeterStore.getState().startLive();

  await play(97, 32 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'break']);
  expect(useMeterStore.getState().activeAlert).toBe('break');
});

it('the loudest sound the microphone can report triggers the warning', async () => {
  await useMeterStore.getState().startLive();

  await play(100, MINUTE);

  expect(shownNotifications()).toEqual(['earplugs']);
});

it('a dismissed card stays away while the next warning is not due', async () => {
  await useMeterStore.getState().startLive();
  await play(97, MINUTE);

  useMeterStore.getState().dismissAlert();
  await play(97, 5 * MINUTE);

  expect(useMeterStore.getState().activeAlert).toBeUndefined();
  expect(shownNotifications()).toEqual(['earplugs']);
});

it('measuring continues and the card is shown when the notification fails', async () => {
  mockShow.mockRejectedValue(new Error('refused'));
  await useMeterStore.getState().startLive();

  await play(97, 2 * MINUTE);

  const { micStatus, activeAlert, tally } = useMeterStore.getState();
  expect(micStatus).toBe('listening');
  expect(activeAlert).toBe('earplugs');
  expect(Math.round(tally?.totalSeconds ?? 0)).toBe(2 * MINUTE);
});

it('a new measurement can warn again', async () => {
  await useMeterStore.getState().startLive();
  await play(97, MINUTE);
  await useMeterStore.getState().stopLive();
  expect(useMeterStore.getState().activeAlert).toBeUndefined();

  await useMeterStore.getState().startLive();
  await play(97, MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'earplugs']);
});

it('"Stop" in the measuring notification saves the session and ends the warnings', async () => {
  await useMeterStore.getState().startLive();
  await play(97, MINUTE);

  mockMicrophone.onRecorderStatus?.({ isFinished: true });
  await play(97, 5 * MINUTE);

  expect(useMeterStore.getState().micStatus).toBe('idle');
  expect(useSessionsStore.getState().sessions).toHaveLength(1);
  expect(shownNotifications()).toEqual(['earplugs']);
});

// settings-profile Story_002: the user's warning settings, through the same chain.

it('with default settings the notification vibrates', async () => {
  await useMeterStore.getState().startLive();

  await play(97, MINUTE);

  expect(usedChannels()).toEqual(['hearing-warnings']);
});

it('with notifications off there is no notification, but the card is shown', async () => {
  await useSettingsStore.getState().setNotifications(false);
  await useMeterStore.getState().startLive();

  await play(97, 32 * MINUTE);

  expect(shownNotifications()).toEqual([]);
  expect(useMeterStore.getState().activeAlert).toBe('break');
});

it('with vibration off the notification uses the channel without vibration', async () => {
  await useSettingsStore.getState().setVibration(false);
  await useMeterStore.getState().startLive();

  await play(97, MINUTE);

  expect(shownNotifications()).toEqual(['earplugs']);
  expect(usedChannels()).toEqual(['hearing-warnings-no-vibration']);
});

it('a setting changed during a measurement applies to the next warning', async () => {
  await useMeterStore.getState().startLive();
  await play(97, MINUTE);

  await useSettingsStore.getState().setVibration(false);
  await play(97, 31 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'break']);
  expect(usedChannels()).toEqual(['hearing-warnings', 'hearing-warnings-no-vibration']);
});

// daily-dose Story_002: earlier sessions of the last 24 hours count for the break reminder.

const earlierSession = (hoursAgo: number, dosePercent: number) => ({
  id: `earlier-${hoursAgo}`,
  startedAt: new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString(),
  durationSeconds: 3600,
  averageDb: 95,
  peakDb: 104,
  dosePercent,
});

it('with 90% used earlier today, a few loud minutes give the break notification', async () => {
  useSessionsStore.setState({ sessions: [earlierSession(2, 90)] });
  await useMeterStore.getState().startLive();

  await play(97, 4 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'break']);
});

it('a session from more than 24 hours ago does not count', async () => {
  useSessionsStore.setState({ sessions: [earlierSession(25, 90)] });
  await useMeterStore.getState().startLive();

  await play(97, 4 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs']);
});

it('sessions waiting on the phone count too', async () => {
  useSessionsStore.setState({ pendingSessions: [earlierSession(1, 90)] });
  await useMeterStore.getState().startLive();

  await play(97, 4 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'break']);
});

it('sessions that load during the measurement count from then on', async () => {
  await useMeterStore.getState().startLive();
  await play(97, MINUTE);

  useSessionsStore.setState({ sessions: [earlierSession(2, 95)] });
  await play(97, 3 * MINUTE);

  expect(shownNotifications()).toEqual(['earplugs', 'break']);
});
