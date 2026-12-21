import { create } from 'zustand';
import { hasPhoneNotifications } from '@/services/exposureNotificationService';
import { loadWarningSettings, saveWarningSettings } from '@/services/settingsService';
import type { WarningSettings } from '@/types/WarningSettings';
import { DEFAULT_WARNING_SETTINGS } from '@/utils/warningSettings';

interface SettingsState {
  // Starts with the defaults, so a warning that fires before loading is done isn't lost (R-010).
  warnings: WarningSettings;
  // False in the PWA: the warning switches aren't shown there.
  phoneNotificationsAvailable: boolean;
  // Reads the saved settings once at app start.
  load: () => Promise<void>;
  setNotifications: (on: boolean) => Promise<void>;
  setVibration: (on: boolean) => Promise<void>;
}

// settings-profile Story_002. Kept in a store so the meter store can read the current choice
// the moment a warning fires, also in the background (ADR006).
export const useSettingsStore = create<SettingsState>((set, get) => {
  // A switch applies straight away (no Save button), then it's stored for the next start.
  const change = async (changes: Partial<WarningSettings>) => {
    const warnings = { ...get().warnings, ...changes };
    set({ warnings });
    await saveWarningSettings(warnings);
  };

  return {
    warnings: DEFAULT_WARNING_SETTINGS,
    phoneNotificationsAvailable: hasPhoneNotifications(),
    load: async () => {
      set({ warnings: await loadWarningSettings() });
    },
    setNotifications: (on) => change({ notifications: on }),
    setVibration: (on) => change({ vibration: on }),
  };
});
