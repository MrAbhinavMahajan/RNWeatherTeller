import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_SETTINGS, type Settings } from '@/core/domain/settings';
import { kvStorage } from '@/core/storage/kv';

interface SettingsStore extends Settings {
  update: (change: Partial<Settings>) => void;
  updateUnits: (change: Partial<Settings['units']>) => void;
  updateAtmosphere: (change: Partial<Settings['atmosphere']>) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (change) => set(change),
      updateUnits: (change) => set((state) => ({ units: { ...state.units, ...change } })),
      updateAtmosphere: (change) => set((state) => ({ atmosphere: { ...state.atmosphere, ...change } })),
    }),
    { name: 'settings', storage: createJSONStorage(() => kvStorage) },
  ),
);
