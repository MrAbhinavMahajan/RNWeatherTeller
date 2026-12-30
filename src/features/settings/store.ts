import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_PREFERENCES, type Preferences } from '@/core/domain/preferences';
import { kvStorage } from '@/core/storage/kv';

interface PreferencesStore extends Preferences {
  update: (change: Partial<Preferences>) => void;
}

export const usePreferences = create<PreferencesStore>()(
  persist((set) => ({ ...DEFAULT_PREFERENCES, update: (change) => set(change) }), {
    name: 'preferences',
    storage: createJSONStorage(() => kvStorage),
  }),
);
