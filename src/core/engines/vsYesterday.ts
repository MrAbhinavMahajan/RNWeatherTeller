import type { TemperatureUnit } from '@/core/domain/preferences';
import type { WeatherSnapshot } from '@/core/domain/weather';

import { hoursBetween } from './timezone';
import { displayTemperatureDelta } from './units';

function humidityPhrase(deltaPct: number): string | null {
  const size = Math.abs(deltaPct);
  if (size < 10) return null;
  return `${size >= 20 ? 'much ' : ''}${deltaPct > 0 ? 'more' : 'less'} humid`;
}

/** Compares now with the same hour yesterday. Returns null when that hour is missing. */
export function compareToYesterday(snapshot: WeatherSnapshot, unit: TemperatureUnit): string | null {
  const { current, hourly } = snapshot;
  const then = hourly.find((point) => Math.abs(hoursBetween(point.time, current.time) - 24) <= 0.5);
  if (!then) return null;

  const degrees = displayTemperatureDelta(current.temperatureC - then.temperatureC, unit);
  const temperature =
    degrees === 0 ? 'Same as yesterday' : `${Math.abs(degrees)}° ${degrees > 0 ? 'warmer' : 'cooler'}`;
  const humidity = humidityPhrase(current.humidityPct - then.humidityPct);
  return humidity ? `${temperature}, ${humidity}` : temperature;
}
