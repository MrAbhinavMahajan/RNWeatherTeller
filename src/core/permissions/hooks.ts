import { useEffect } from 'react';
import { AppState } from 'react-native';

import { permissions } from './index';
import { usePermissionStore } from './store';
import type { PermissionId, PermissionState } from './types';

/** The live state of a permission. Undefined until the first read. */
export function usePermission(id: PermissionId): PermissionState | undefined {
  useEffect(() => void permissions.refresh(id), [id]);
  return usePermissionStore((store) => store.states[id]);
}

/** Reads known permissions again when the app returns, because the user can change them in Settings. */
export function usePermissionSync(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      for (const id of Object.keys(usePermissionStore.getState().states) as PermissionId[]) {
        void permissions.refresh(id);
      }
    });
    return () => subscription.remove();
  }, []);
}
