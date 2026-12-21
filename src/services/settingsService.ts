import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WarningSettings } from '@/types/WarningSettings';
import { readWarningSettings } from '@/utils/warningSettings';

// Warning settings belong to the device, not the account (settings-profile BR-SET-002, ADR006).
// Only this file knows where they're stored. AsyncStorage also works in the browser (localStorage).
const STORAGE_KEY = 'earguard.warning-settings';

/**
 * Reads the saved warning settings (settings-profile Story_002).
 * Nothing saved, damaged data or storage that can't be read: the defaults (AF-SET-006).
 */
export async function loadWarningSettings(): Promise<WarningSettings> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    return readWarningSettings(saved === null ? undefined : JSON.parse(saved));
  } catch {
    // JSON.parse or the storage failed: see above.
    return readWarningSettings(undefined);
  }
}

/**
 * Saves the warning settings on the device (settings-profile Story_002).
 * Never throws: if the phone can't store it (very rare, the storage is local), the choice still
 * applies until the app is closed, and the switch on screen shows what applies.
 */
export async function saveWarningSettings(settings: WarningSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // See above: the store keeps the choice in memory.
  }
}
