import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MeasurementSession } from '@/types/MeasurementSession';
import { readPendingSessions } from '@/utils/pendingSessions';

// Sessions that are on the phone but not uploaded yet (offline-sessions, ADR007).
// One list per user, so another account on the same phone never sees or uploads them (BR-OFF-002).
const storageKey = (userId: string) => `earguard.pending-sessions.${userId}`;

/**
 * Reads this user's waiting sessions, oldest first (offline-sessions Story_001).
 * Nothing stored, damaged data or storage that can't be read: an empty list.
 */
export async function loadPendingSessions(userId: string): Promise<MeasurementSession[]> {
  try {
    const saved = await AsyncStorage.getItem(storageKey(userId));
    return readPendingSessions(saved === null ? undefined : JSON.parse(saved));
  } catch {
    // JSON.parse or the storage failed: see above.
    return [];
  }
}

/**
 * Replaces this user's waiting sessions on the phone (offline-sessions Story_001, Story_002).
 * Never throws: if the phone can't store it (very rare, the storage is local), the list still
 * exists in memory and is uploaded while the app stays open.
 */
export async function savePendingSessions(userId: string, sessions: MeasurementSession[]): Promise<void> {
  try {
    if (sessions.length === 0) {
      await AsyncStorage.removeItem(storageKey(userId));
    } else {
      await AsyncStorage.setItem(storageKey(userId), JSON.stringify(sessions));
    }
  } catch {
    // See above: the store keeps the list in memory.
  }
}
