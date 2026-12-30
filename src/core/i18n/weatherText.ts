import type { TFunction } from 'i18next';

import { formatHour, type ClockFormat } from '@/core/engines/formatters';
import type { HumanSummary } from '@/core/engines/humanSummary';
import type { RainNowcast } from '@/core/engines/rainNowcast';
import type { YesterdayDelta } from '@/core/engines/vsYesterday';

/** Turns engine results (keys and raw parameters) into sentences in the active language. */

export function summaryText(t: TFunction, summary: HumanSummary, clock: ClockFormat): string {
  return t(summary.key, {
    feel: 'feel' in summary ? t(summary.feel) : '',
    sky: 'sky' in summary ? t(summary.sky) : '',
    time: 'time' in summary ? formatHour(summary.time, clock) : '',
  });
}

export function nowcastText(t: TFunction, nowcast: RainNowcast): string {
  return 'count' in nowcast ? t(nowcast.key, { count: nowcast.count }) : t(nowcast.key);
}

export function deltaText(t: TFunction, delta: YesterdayDelta): string {
  const temperature =
    'count' in delta.temperature
      ? t(delta.temperature.key, { count: delta.temperature.count })
      : t(delta.temperature.key);
  return delta.humidity ? t('delta.withHumidity', { temperature, humidity: t(delta.humidity) }) : temperature;
}
