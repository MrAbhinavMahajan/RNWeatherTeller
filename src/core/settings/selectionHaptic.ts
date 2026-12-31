import * as Haptics from 'expo-haptics';

import { useSettingsStore } from './store';

/** A light tick, unless the user turned haptics off. */
export function selectionHaptic(): void {
  if (useSettingsStore.getState().atmosphere.haptics) {
    void Haptics.selectionAsync();
  }
}
