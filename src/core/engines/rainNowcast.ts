import type { NowcastPoint } from '@/core/domain/weather';

const STEP_MINUTES = 15;
const WET_MM = 0.1;

export type RainNowcast =
  | { key: 'rain.none' | 'rain.allHour'; active: boolean }
  | { key: 'rain.startsIn' | 'rain.stopsIn'; count: number; active: true };

/** `count` is in minutes. `active` = rain falls now or starts in the next hour. */
export function describeNowcast(points: NowcastPoint[]): RainNowcast {
  const wet = points.map((point) => point.precipMm >= WET_MM);
  const firstWet = wet.indexOf(true);
  if (firstWet === -1) return { key: 'rain.none', active: false };
  if (firstWet > 0) return { key: 'rain.startsIn', count: firstWet * STEP_MINUTES, active: true };

  const firstDry = wet.indexOf(false);
  return firstDry === -1
    ? { key: 'rain.allHour', active: true }
    : { key: 'rain.stopsIn', count: firstDry * STEP_MINUTES, active: true };
}
