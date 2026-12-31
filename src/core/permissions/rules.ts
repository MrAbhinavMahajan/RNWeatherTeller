import type { Declines, PermissionState, PermissionTrigger } from './types';

const DAY_MS = 24 * 60 * 60_000;
/** Wait after the first, second and each later "Not now". */
const COOLDOWN_DAYS = [3, 14, 60] as const;

export function isUsable(state: PermissionState): boolean {
  return state === 'granted' || state === 'limited';
}

/** Maps the response shape that all Expo modules share. */
export function stateFrom(
  response: { granted: boolean; canAskAgain: boolean; status: string },
  limited = false,
): PermissionState {
  if (limited) return 'limited';
  if (response.granted) return 'granted';
  if (response.status === 'undetermined') return 'undetermined';
  return response.canAskAgain ? 'denied_can_ask' : 'blocked';
}

export function isCoolingDown(declines: Declines | undefined, now: number): boolean {
  if (!declines) return false;
  const step = Math.min(declines.count, COOLDOWN_DAYS.length) - 1;
  return now - declines.lastAt < (COOLDOWN_DAYS[step] ?? 0) * DAY_MS;
}

export type NextStep = 'none' | 'explain' | 'request' | 'open_settings';

export function nextStep(
  state: PermissionState,
  context: { trigger: PermissionTrigger; coolingDown: boolean; alwaysExplain?: boolean },
): NextStep {
  const { trigger, coolingDown, alwaysExplain } = context;
  if (isUsable(state) || state === 'unavailable') return 'none';
  if (state === 'blocked') return trigger === 'tap' ? 'open_settings' : 'none';
  if (trigger === 'tap') return alwaysExplain ? 'explain' : 'request';
  return coolingDown ? 'none' : 'explain';
}
