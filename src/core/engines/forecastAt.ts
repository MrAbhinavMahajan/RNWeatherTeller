import type { DailyPoint, WeatherSnapshot } from '@core/domain/weather';

import { sunEvents, sunStateAt } from './sun';

const HOUR_MS = 3_600_000;

/** The city-local day that contains `time`. */
export function dayOf(daily: DailyPoint[], time: number): DailyPoint | undefined {
  return daily.findLast((day) => day.time <= time);
}

/** The snapshot as it will be at `time`. Null when the forecast does not reach that far. */
export function snapshotAt(snapshot: WeatherSnapshot, time: number): WeatherSnapshot | null {
  const { current, hourly, daily, nowcast } = snapshot;
  if (time <= current.time) return snapshot;
  const hour = hourly.findLast((point) => point.time <= time);
  if (!hour || time - hour.time >= HOUR_MS) return null;
  const { body } = sunStateAt(time, sunEvents(daily), current.isDay);
  return {
    ...snapshot,
    current: { ...current, ...hour, time, isDay: body === 'sun' },
    nowcast: nowcast.filter((point) => point.time > time),
  };
}

/** An old snapshot from the cache, moved to `now`. A recent one stays as it is. */
export function catchUp(snapshot: WeatherSnapshot, now: number): WeatherSnapshot {
  if (now - snapshot.current.time < HOUR_MS) return snapshot;
  return snapshotAt(snapshot, now) ?? snapshot;
}
