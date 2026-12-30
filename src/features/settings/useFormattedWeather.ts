import { useMemo } from 'react';

import type { ResolvedSettings } from '@/core/domain/settings';
import type { ClockFormat } from '@/core/engines/formatters';
import { resolveSettings } from '@/core/engines/resolveSettings';
import { convertTemperature, convertWind } from '@/core/engines/units';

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
export function useFormattedWeather(): WeatherFormat {
  const resolved = useResolvedSettings();
  return useMemo(
    () => ({
      ...resolved,
      windUnit: resolved.wind,
      temperature: (celsius: number) => Math.round(convertTemperature(celsius, resolved.temp)),
      wind: (kmh: number) => Math.round(convertWind(kmh, resolved.wind)),
      clock: (timeZone: string) => ({ timeZone, language: resolved.language, hour12: resolved.hour12 }),
    }),
    [resolved],
  );
}
