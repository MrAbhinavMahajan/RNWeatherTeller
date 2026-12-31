import type { TemperatureUnit } from '@core/domain/settings';
import type { WeatherSnapshot } from '@core/domain/weather';

import { hoursBetween } from './timezone';
import { convertTemperatureDelta } from './units';

type HumidityChangeKey =
  'delta.muchMoreHumid' | 'delta.moreHumid' | 'delta.lessHumid' | 'delta.muchLessHumid';

export interface YesterdayDelta {
  temperature: { key: 'delta.same' } | { key: 'delta.warmer' | 'delta.cooler'; count: number };
  /** Null when the change is too small to feel. */
  humidity: HumidityChangeKey | null;
}

function humidityChange(deltaPct: number): HumidityChangeKey | null {
  const size = Math.abs(deltaPct);
  if (size < 10) return null;
  if (deltaPct > 0) return size >= 20 ? 'delta.muchMoreHumid' : 'delta.moreHumid';
  return size >= 20 ? 'delta.muchLessHumid' : 'delta.lessHumid';
}

/** Compares now with the same hour yesterday. Returns null when that hour is missing. */
export function compareToYesterday(
  snapshot: WeatherSnapshot,
  unit: TemperatureUnit,
): YesterdayDelta | null {
  const { current, hourly } = snapshot;
  const then = hourly.find((point) => Math.abs(hoursBetween(point.time, current.time) - 24) <= 0.5);
  if (!then) return null;

  const degrees = Math.round(
    convertTemperatureDelta(current.temperatureC - then.temperatureC, unit),
  );
  return {
    temperature:
      degrees === 0
        ? { key: 'delta.same' }
        : { key: degrees > 0 ? 'delta.warmer' : 'delta.cooler', count: Math.abs(degrees) },
    humidity: humidityChange(current.humidityPct - then.humidityPct),
  };
}
