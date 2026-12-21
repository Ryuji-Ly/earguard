import { create } from 'zustand';
import { getDemoReadings } from '@/services/soundService';
import { startListening } from '@/services/microphoneService';
import { openAppSettings } from '@/services/deviceSettingsService';
import { showExposureNotification } from '@/services/exposureNotificationService';
import { useSessionsStore } from '@/state/useSessionsStore';
import { useSettingsStore } from '@/state/useSettingsStore';
import { doseInLast24Hours } from '@/utils/dailyDose';
import { addReading, startTally, summariseTally, type ExposureTally } from '@/utils/exposure';
import { checkForAlert, startAlertTracker, type AlertTracker } from '@/utils/exposureAlerts';
import { getNotificationStyle } from '@/utils/warningSettings';
import type { DemoReading } from '@/types/DemoReading';
import type { ExposureAlert } from '@/types/ExposureAlert';
import type { MicrophoneSession, MicrophoneStatus } from '@/types/Microphone';

export type MeterMode = 'demo' | 'live';

interface MeterState {
  mode: MeterMode;
  demoReadings: DemoReading[];
  selectedDemoId: string;
  micStatus: MicrophoneStatus;
  // Latest live measurement; undefined until the first reading arrives.
  liveDb: number | undefined;
  // Kept in the store (not in a page) so measuring continues while you switch tabs.
  session: MicrophoneSession | undefined;
  // Running totals of the current live session (duration, average, dose).
  tally: ExposureTally | undefined;
  // When the previous reading arrived (ms), to know how long each reading lasted.
  lastReadingAt: number | undefined;
  // Which warnings this measurement already gave (exposure-notifications).
  alertTracker: AlertTracker;
  // The warning shown on the Meter tab, until the user dismisses it or the measurement ends.
  activeAlert: ExposureAlert | undefined;
  dismissAlert: () => void;
  selectDemo: (id: string) => void;
  startLive: () => Promise<void>;
  // Stops measuring and saves the session (resolves once the save attempt is done).
  stopLive: () => Promise<void>;
  // Opens the phone's settings for EarGuard, after the microphone was blocked (Android only).
  openMicrophoneSettings: () => Promise<void>;
}

const initialReadings = getDemoReadings();

export const useMeterStore = create<MeterState>((set, get) => ({
  mode: 'demo',
  demoReadings: initialReadings,
  selectedDemoId: initialReadings[0]?.id ?? '',
  micStatus: 'idle',
  liveDb: undefined,
  session: undefined,
  tally: undefined,
  lastReadingAt: undefined,
  alertTracker: startAlertTracker(),
  activeAlert: undefined,

  dismissAlert: () => set({ activeAlert: undefined }),

  selectDemo: (id) => set({ selectedDemoId: id }),

  startLive: async () => {
    const { micStatus } = get();
    if (micStatus === 'requesting' || micStatus === 'listening') {
      return;
    }
    set({ micStatus: 'requesting' });
    // A new session starts: the summary of the previous one is no longer relevant.
    useSessionsStore.getState().clearLastSession();

    const handleReading = (db: number) => {
      const now = Date.now();
      const { tally, lastReadingAt, alertTracker, activeAlert } = get();
      if (tally === undefined) return;
      const seconds = lastReadingAt === undefined ? 0 : (now - lastReadingAt) / 1000;
      const updatedTally = addReading(tally, db, seconds);
      // Earlier sessions of the last 24 hours, uploaded or waiting on the phone. Worked out on every
      // reading, so sessions that finish loading during the measurement still count (daily-dose R-013).
      const { sessions, pendingSessions } = useSessionsStore.getState();
      const earlierDose = doseInLast24Hours([...sessions, ...pendingSessions], new Date(now));
      const { tracker, alert } = checkForAlert(alertTracker, updatedTally, earlierDose);
      set({
        liveDb: db,
        tally: updatedTally,
        lastReadingAt: now,
        alertTracker: tracker,
        activeAlert: alert ?? activeAlert,
      });
      if (alert !== undefined) {
        // The card above always shows; the notification follows the user's settings, read now so a
        // change applies to the next warning (settings-profile Story_002).
        void showExposureNotification(alert, getNotificationStyle(useSettingsStore.getState().warnings));
      }
    };
    // Stopped from Android's notification: same as the stop button, so the session is saved
    // (background-measuring Story_003).
    const handleEnded = () => void get().stopLive();

    const result = await startListening(handleReading, handleEnded);
    if (!result.ok) {
      // Fall back to demo mode; micStatus tells the UI which message to show.
      set({ micStatus: result.error, mode: 'demo' });
      return;
    }
    set({
      session: result.session,
      micStatus: 'listening',
      mode: 'live',
      liveDb: undefined,
      tally: startTally(new Date()),
      lastReadingAt: Date.now(),
      alertTracker: startAlertTracker(),
      activeAlert: undefined,
    });
  },

  stopLive: async () => {
    const { session, tally } = get();
    session?.stop();
    set({
      session: undefined,
      micStatus: 'idle',
      mode: 'demo',
      liveDb: undefined,
      tally: undefined,
      lastReadingAt: undefined,
      activeAlert: undefined,
    });
    if (tally !== undefined) {
      // Hand the finished session to the sessions store, which saves it to Supabase.
      await useSessionsStore.getState().recordSession(summariseTally(tally));
    }
  },

  // native-microphone Story_002 (AF-MIC-002): the only way back after "don't ask again".
  // The status stays 'blocked' so the user can press "Try again" after returning.
  openMicrophoneSettings: () => openAppSettings(),
}));
