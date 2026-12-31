import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage } from '@core/storage/mmkv';

import type { Declines, PermissionId, PermissionState } from './types';

export interface PermissionPrompt {
  id: PermissionId;
  /** `explain` comes before the system dialog. `settings` is for a blocked permission. */
  kind: 'explain' | 'settings';
  answer: (accepted: boolean) => void;
}

interface PermissionStore {
  /** The last known states. A permission that nothing has read is absent. */
  states: Partial<Record<PermissionId, PermissionState>>;
  declines: Partial<Record<PermissionId, Declines>>;
  prompt: PermissionPrompt | null;
}

/** Only `declines` persists. The OS owns the states, so they are read again at each launch. */
export const usePermissionStore = create<PermissionStore>()(
  persist((): PermissionStore => ({ states: {}, declines: {}, prompt: null }), {
    name: 'permissions',
    storage: createJSONStorage(() => kvStorage),
    partialize: ({ declines }) => ({ declines }),
  }),
);

/** Shows a prompt and waits for its answer. A second answer has no effect. */
export function showPrompt(id: PermissionId, kind: PermissionPrompt['kind']): Promise<boolean> {
  return new Promise((resolve) => {
    const prompt: PermissionPrompt = {
      id,
      kind,
      answer: (accepted) => {
        if (usePermissionStore.getState().prompt !== prompt) return;
        usePermissionStore.setState({ prompt: null });
        resolve(accepted);
      },
    };
    usePermissionStore.setState({ prompt });
  });
}
