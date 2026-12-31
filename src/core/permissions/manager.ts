import { logger } from '@core/telemetry/logger';

import { createQueue } from './queue';
import { isCoolingDown, isUsable, nextStep } from './rules';
import { showPrompt, usePermissionStore } from './store';
import type { PermissionId, PermissionRegistry, PermissionState, PermissionTrigger } from './types';

export function createPermissionManager(registry: PermissionRegistry, openSettings: () => void) {
  const enqueue = createQueue();

  async function read(
    id: PermissionId,
    action: () => Promise<PermissionState>,
  ): Promise<PermissionState> {
    const state = await action().catch((error: unknown): PermissionState => {
      logger.warn(`Permission is not available: ${id}`, error);
      return 'unavailable';
    });
    usePermissionStore.setState(({ states }) => ({ states: { ...states, [id]: state } }));
    return state;
  }

  function setDeclined(id: PermissionId, declined: boolean): void {
    usePermissionStore.setState(({ declines }) => ({
      declines: {
        ...declines,
        [id]: declined ? { count: (declines[id]?.count ?? 0) + 1, lastAt: Date.now() } : undefined,
      },
    }));
  }

  async function resolve(id: PermissionId, trigger: PermissionTrigger): Promise<PermissionState> {
    const { prerequisite, alwaysExplain, check, request } = registry[id];
    const state = await read(id, check);
    const coolingDown = isCoolingDown(usePermissionStore.getState().declines[id], Date.now());
    const step = nextStep(state, { trigger, coolingDown, alwaysExplain });
    if (step === 'none') return state;
    // Not queued: this job already holds the queue.
    if (prerequisite && !isUsable(await resolve(prerequisite, trigger))) return state;

    if (step === 'open_settings') {
      if (await showPrompt(id, 'settings')) openSettings();
      return state;
    }
    if (step === 'explain' && !(await showPrompt(id, 'explain'))) {
      setDeclined(id, true);
      return state;
    }
    const answer = await read(id, request);
    if (isUsable(answer)) setDeclined(id, false);
    return answer;
  }

  return {
    /** Gets a permission: prerequisite, explanation, system dialog. One request runs at a time. */
    ensure: (id: PermissionId, trigger: PermissionTrigger) => enqueue(() => resolve(id, trigger)),
    /** Reads the state from the OS. Never shows a dialog. */
    refresh: (id: PermissionId) => read(id, registry[id].check),
  };
}
