import { create } from 'zustand';
import { loadPendingSessions, savePendingSessions } from '@/services/pendingSessionService';
import { deleteSession, getSessions, newSessionId, saveSession } from '@/services/sessionService';
import { useAuthStore } from '@/state/useAuthStore';
import type { LoadStatus } from '@/types/LoadStatus';
import type { MeasurementSession, NewMeasurementSession } from '@/types/MeasurementSession';

// Shorter sessions are usually an accidental start/stop; not worth a row in the history.
export const MIN_SESSION_SECONDS = 10;

// What happened to the session that just ended (shown on the Meter tab).
// waiting: kept on the phone, not uploaded yet (offline-sessions Story_001).
export type SaveStatus = 'saving' | 'saved' | 'waiting' | 'tooShort';

interface SessionsState {
  // History, cached: loaded once, then kept up to date when sessions are uploaded.
  sessions: MeasurementSession[];
  status: LoadStatus;
  errorMessage: string | undefined;
  // Finished sessions on the phone that aren't uploaded yet, oldest first (offline-sessions).
  pendingSessions: MeasurementSession[];
  // Whose waiting list is in memory; undefined until it's read from the phone.
  pendingUserId: string | undefined;
  // Why the last upload stopped, if it did.
  uploadError: string | undefined;
  // The most recently finished session and whether it was saved.
  lastSession: NewMeasurementSession | undefined;
  lastSessionId: string | undefined;
  saveStatus: SaveStatus | undefined;
  // The session being deleted right now, and why the last delete failed (if it did).
  deletingId: string | undefined;
  deleteError: string | undefined;
  loadSessions: (force?: boolean) => Promise<void>;
  recordSession: (session: NewMeasurementSession) => Promise<void>;
  // Uploads the waiting sessions; resolves when done or stopped by a failure.
  uploadPending: () => Promise<void>;
  clearLastSession: () => void;
  removeSession: (id: string) => Promise<void>;
  // Forget everything, e.g. on logout, so the next user never sees these sessions.
  // Waiting sessions stay on the phone for their own user.
  reset: () => void;
}

// The data part of the store (no actions); reused by reset().
type SessionsData = Omit<
  SessionsState,
  'loadSessions' | 'recordSession' | 'uploadPending' | 'clearLastSession' | 'removeSession' | 'reset'
>;

const initialState: SessionsData = {
  sessions: [],
  status: 'idle',
  errorMessage: undefined,
  pendingSessions: [],
  pendingUserId: undefined,
  uploadError: undefined,
  lastSession: undefined,
  lastSessionId: undefined,
  saveStatus: undefined,
  deletingId: undefined,
  deleteError: undefined,
};

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export const useSessionsStore = create<SessionsState>((set, get) => {
  // The upload that is running now, so a second request waits for it instead of uploading the
  // same sessions at the same time (R-011).
  let runningUpload: Promise<void> | undefined;

  // Reads the logged-in user's waiting list from the phone, once per user (BR-OFF-002).
  const ensurePendingLoaded = async () => {
    const userId = useAuthStore.getState().user?.id;
    if (userId === undefined || userId === get().pendingUserId) return;
    const pendingSessions = await loadPendingSessions(userId);
    set({ pendingSessions, pendingUserId: userId });
  };

  // Changes the waiting list in memory and on the phone.
  const setPending = async (pendingSessions: MeasurementSession[]) => {
    set({ pendingSessions });
    const { pendingUserId } = get();
    if (pendingUserId !== undefined) {
      await savePendingSessions(pendingUserId, pendingSessions);
    }
  };

  // Uploads the waiting sessions oldest first; stops at the first failure, because without a
  // connection the rest would fail too (offline-sessions Story_002, BR-OFF-003).
  const uploadAll = async () => {
    await ensurePendingLoaded();
    for (let oldest = get().pendingSessions[0]; oldest !== undefined; oldest = get().pendingSessions[0]) {
      try {
        await saveSession(oldest);
      } catch (error) {
        set({ uploadError: messageOf(error, 'Could not upload your sessions.') });
        return;
      }
      const uploaded = oldest;
      set({ sessions: [uploaded, ...get().sessions], uploadError: undefined });
      await setPending(get().pendingSessions.filter((session) => session.id !== uploaded.id));
    }
    // The session on the Meter tab may have been uploaded in this run.
    const { saveStatus, lastSessionId, pendingSessions } = get();
    if (saveStatus === 'waiting' && !pendingSessions.some((session) => session.id === lastSessionId)) {
      set({ saveStatus: 'saved' });
    }
  };

  return {
    ...initialState,

    // offline-sessions Story_002: opening (or pulling down) the History tab also uploads waiting
    // sessions, before the history is fetched so it already contains them.
    loadSessions: async (force = false) => {
      await get().uploadPending();
      const { status } = get();
      if (status === 'loading' || (status === 'loaded' && !force)) return;
      set({ status: 'loading', errorMessage: undefined });
      try {
        const sessions = await getSessions();
        set({ sessions, status: 'loaded' });
      } catch (error) {
        set({ status: 'error', errorMessage: messageOf(error, 'Could not load your sessions.') });
      }
    },

    // offline-sessions Story_001: the session is kept on the phone first, with its own id, and then
    // uploaded. Without a connection it stays waiting instead of being lost (NFR-REL-003).
    recordSession: async (newSession) => {
      if (newSession.durationSeconds < MIN_SESSION_SECONDS) {
        set({ lastSession: newSession, lastSessionId: undefined, saveStatus: 'tooShort' });
        return;
      }
      const session: MeasurementSession = { id: newSessionId(), ...newSession };
      set({ lastSession: newSession, lastSessionId: session.id, saveStatus: 'saving' });
      await ensurePendingLoaded();
      await setPending([...get().pendingSessions, session]);
      await get().uploadPending();
      const stillWaiting = get().pendingSessions.some((pending) => pending.id === session.id);
      // Only if this is still the session on the Meter tab (a new measurement may have started).
      if (get().lastSessionId === session.id) {
        set({ saveStatus: stillWaiting ? 'waiting' : 'saved' });
      }
    },

    uploadPending: async () => {
      while (runningUpload !== undefined) {
        await runningUpload;
      }
      runningUpload = uploadAll();
      try {
        await runningUpload;
      } finally {
        runningUpload = undefined;
      }
    },

    clearLastSession: () => set({ lastSession: undefined, lastSessionId: undefined, saveStatus: undefined }),

    // A waiting session only exists on the phone, so deleting it needs no connection (AF-OFF-004).
    removeSession: async (id) => {
      set({ deletingId: id, deleteError: undefined });
      try {
        if (get().pendingSessions.some((session) => session.id === id)) {
          await setPending(get().pendingSessions.filter((session) => session.id !== id));
        } else {
          await deleteSession(id);
          set({ sessions: get().sessions.filter((session) => session.id !== id) });
        }
      } catch (error) {
        set({ deleteError: messageOf(error, 'Could not delete this session.') });
      } finally {
        set({ deletingId: undefined });
      }
    },

    reset: () => set(initialState),
  };
});
