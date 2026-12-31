import type { DailyPoint } from '@core/domain/weather';
import type { SkyLight } from '@core/theme/atmosphere';

export interface SunEvent {
  time: number;
  rise: boolean;
}

export interface SunState extends SkyLight {
  body: 'sun' | 'moon';
  /** 0 at rise, 1 at set, for the body that is above the horizon. */
  progress: number;
}

const MINUTE_MS = 60_000;
/** Half of the time in which day becomes night, centred on sunrise or sunset. */
const TWILIGHT_MS = 40 * MINUTE_MS;

export function sunEvents(days: DailyPoint[]): SunEvent[] {
  return days
    .flatMap((day) => [
      { time: day.sunrise, rise: true },
      { time: day.sunset, rise: false },
    ])
    .sort((a, b) => a.time - b.time);
}

function smooth(x: number): number {
  'worklet';
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** 0 outside `from`..`to`, and 1 at `peak`. All values are minutes from the event. */
function bump(minutes: number, from: number, peak: number, to: number): number {
  'worklet';
  return smooth(minutes < peak ? (minutes - from) / (peak - from) : (to - minutes) / (to - peak));
}

/** `events` must be in time order. `isDay` is the fallback when no event pair brackets `nowMs`. */
export function sunStateAt(nowMs: number, events: SunEvent[], isDay: boolean): SunState {
  'worklet';
  const nextIndex = events.findIndex((event) => event.time > nowMs);
  const previous = events[nextIndex - 1];
  const next = events[nextIndex];
  if (!previous || !next || previous.rise === next.rise) {
    return {
      body: isDay ? 'sun' : 'moon',
      progress: 0.5,
      daylight: isDay ? 1 : 0,
      dawn: 0,
      golden: 0,
    };
  }

  const [rise, set] = previous.rise ? [previous, next] : [next, previous];
  const fromHorizon = Math.min(nowMs - previous.time, next.time - nowMs) / TWILIGHT_MS;
  return {
    body: previous.rise ? 'sun' : 'moon',
    progress: (nowMs - previous.time) / (next.time - previous.time),
    daylight: smooth(0.5 + (previous.rise ? 0.5 : -0.5) * fromHorizon),
    dawn: bump((nowMs - rise.time) / MINUTE_MS, -60, 5, 80),
    golden: bump((nowMs - set.time) / MINUTE_MS, -90, -15, 50),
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
