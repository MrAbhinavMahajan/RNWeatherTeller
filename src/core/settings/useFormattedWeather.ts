import { useMemo } from 'react';

import type { ResolvedSettings } from '@core/domain/settings';
import { convertTemperature, convertWind } from '@core/engines/units';
import type { ClockFormat } from '@core/i18n/formatters';
import { resolveSettings } from '@core/i18n/resolver';

import { deviceLocale } from './device';
import { useSettingsStore } from './store';

export function useResolvedSettings(): ResolvedSettings {
  const settings = useSettingsStore();
  return useMemo(() => resolveSettings(settings, deviceLocale()), [settings]);
}

export interface WeatherFormat extends Omit<ResolvedSettings, 'wind'> {
  windUnit: ResolvedSettings['wind'];
  /** Whole degrees in the display unit. */
  temperature: (celsius: number) => number;
  /** Whole units of `windUnit`. */
  wind: (kmh: number) => number;
  clock: (timeZone: string) => ClockFormat;
}

/**
 * Presentation-layer conversion. Cached weather stays metric, so a unit change
 * re-renders with new numbers and starts no network request.
 */
function createWeatherFormat(resolved: ResolvedSettings): WeatherFormat {
  return {
    ...resolved,
    windUnit: resolved.wind,
    temperature: (celsius) => Math.round(convertTemperature(celsius, resolved.temp)),
    wind: (kmh) => Math.round(convertWind(kmh, resolved.wind)),
    clock: (timeZone) => ({
      timeZone,
      locale: resolved.formatLocale,
      hour12: resolved.hour12,
    }),
  };
}

export function useFormattedWeather(): WeatherFormat {
  const resolved = useResolvedSettings();
  return useMemo(() => createWeatherFormat(resolved), [resolved]);
}

/** For code outside React: widgets, alerts and the background task. */
export function currentWeatherFormat(): WeatherFormat {
  return createWeatherFormat(resolveSettings(useSettingsStore.getState(), deviceLocale()));
}
