import type { DailyPoint } from '@/core/domain/weather';

export type SkyPhase = 'day' | 'twilight' | 'night';

export interface SunEvent {
  time: number;
  rise: boolean;
}

export interface SunState {
  phase: SkyPhase;
  body: 'sun' | 'moon';
  /** 0 at rise, 1 at set, for the body that is above the horizon. */
  progress: number;
}

const TWILIGHT_MS = 45 * 60_000;

export function sunEvents(days: DailyPoint[]): SunEvent[] {
  return days
    .flatMap((day) => [
      { time: day.sunrise, rise: true },
      { time: day.sunset, rise: false },
    ])
    .sort((a, b) => a.time - b.time);
}

/** `events` must be in time order. `isDay` is the fallback when no event pair brackets `nowMs`. */
export function sunStateAt(nowMs: number, events: SunEvent[], isDay: boolean): SunState {
  'worklet';
  const nextIndex = events.findIndex((event) => event.time > nowMs);
  const previous = events[nextIndex - 1];
  const next = events[nextIndex];
  if (!previous || !next || previous.rise === next.rise) {
    return { phase: isDay ? 'day' : 'night', body: isDay ? 'sun' : 'moon', progress: 0.5 };
  }

  const nearHorizon = Math.min(nowMs - previous.time, next.time - nowMs) <= TWILIGHT_MS;
  return {
    phase: nearHorizon ? 'twilight' : previous.rise ? 'day' : 'night',
    body: previous.rise ? 'sun' : 'moon',
    progress: (nowMs - previous.time) / (next.time - previous.time),
  };
}

const GOLDEN_HOUR_MS = 60 * 60_000;
const GOLDEN_HOUR_NOTICE_MS = 3 * 60 * 60_000;

/**
 * Time until the evening golden hour: the last hour before sunset.
 * 0 = it is golden hour now. Null = it is night, or more than 3 hours remain.
 */
export function msToGoldenHour(nowMs: number, events: SunEvent[]): number | null {
  const next = events.find((event) => event.time > nowMs);
  if (!next || next.rise) return null;
  const wait = Math.max(0, next.time - GOLDEN_HOUR_MS - nowMs);
  return wait <= GOLDEN_HOUR_NOTICE_MS ? wait : null;
}
