import { create } from 'zustand';

import type { SkyScene } from '@core/theme/atmosphere';

interface SimulatorStore {
  open: boolean;
  /** Null = the real weather. */
  scene: SkyScene | null;
}

/** Development only. It is not saved, so a restart shows the real weather. */
export const useSimulator = create<SimulatorStore>()(() => ({ open: false, scene: null }));

export function toggleSimulator(): void {
  useSimulator.setState(({ open }) => ({ open: !open, scene: null }));
}
