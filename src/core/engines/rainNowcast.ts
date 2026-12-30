import type { NowcastPoint } from '@/core/domain/weather';

const STEP_MINUTES = 15;
const WET_MM = 0.1;

export interface RainNowcast {
  text: string;
  /** True when rain falls now or starts in the next hour. */
  active: boolean;
}

export function describeNowcast(points: NowcastPoint[]): RainNowcast {
  const wet = points.map((point) => point.precipMm >= WET_MM);
  const firstWet = wet.indexOf(true);
  if (firstWet === -1) {
    return { text: 'No rain in the next hour.', active: false };
  }
  if (firstWet > 0) {
    return { text: `Rain starts in ${firstWet * STEP_MINUTES} min.`, active: true };
  }
  const firstDry = wet.indexOf(false);
  return {
    text: firstDry === -1 ? 'Rain for the next hour.' : `Rain stops in ${firstDry * STEP_MINUTES} min.`,
    active: true,
  };
}
