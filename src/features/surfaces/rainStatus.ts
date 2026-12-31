import type { TFunction } from 'i18next';

import type { WeatherSnapshot } from '@core/domain/weather';
import { describeNowcast } from '@core/engines/rainNowcast';
import { formatTime, type ClockFormat } from '@core/i18n/formatters';

const MINUTE_MS = 60_000;

export interface RainStatus {
  city: string;
  /** Uses a clock time, not "in 15 minutes", so it stays true while the app sleeps. */
  text: string;
  /** Short form for the Dynamic Island. */
  time: string;
}

/** Null when no rain falls or starts in the next hour. */
export function rainStatus(
  city: string,
  { current, nowcast }: WeatherSnapshot,
  t: TFunction,
  clock: ClockFormat,
): RainStatus | null {
  const rain = describeNowcast(nowcast);
  if (!rain.active) return null;
  if (!('count' in rain)) return { city, text: t('alerts.rainNow'), time: '' };
  const time = formatTime(current.time + rain.count * MINUTE_MS, clock);
  const key = rain.key === 'rain.startsIn' ? 'alerts.rainFrom' : 'alerts.rainUntil';
  return { city, text: t(key, { time }), time };
}
