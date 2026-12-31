import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_SETTINGS, type Settings } from '@core/domain/settings';
import { kvStorage } from '@core/storage/mmkv';

interface SettingsStore extends Settings {
  update: (change: Partial<Settings>) => void;
  updateUnits: (change: Partial<Settings['units']>) => void;
  updateAtmosphere: (change: Partial<Settings['atmosphere']>) => void;
  updateNotifications: (change: Partial<Settings['notifications']>) => void;
  /** Permanent: the language suggestion does not show again in this ISO 3166-2 region. */
  dismissRegion: (regionCode: string) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (change) => set(change),
      updateUnits: (change) => set((state) => ({ units: { ...state.units, ...change } })),
      updateAtmosphere: (change) =>
        set((state) => ({ atmosphere: { ...state.atmosphere, ...change } })),
      updateNotifications: (change) =>
        set((state) => ({ notifications: { ...state.notifications, ...change } })),
      dismissRegion: (regionCode) =>
        set((state) => ({ dismissedRegions: [...state.dismissedRegions, regionCode] })),
    }),
    { name: 'settings', storage: createJSONStorage(() => kvStorage) },
  ),
);
