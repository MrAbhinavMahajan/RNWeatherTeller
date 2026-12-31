import type { GeoLocation, WeatherSnapshot } from '@core/domain/weather';
import { i18n } from '@core/i18n';
import { useSettingsStore } from '@core/settings/store';
import { currentWeatherFormat } from '@core/settings/useFormattedWeather';
import { logger } from '@core/telemetry/logger';

import { scheduleAlerts } from './alertScheduler';
import { publishRain } from './rainActivity';
import { rainStatus } from './rainStatus';
import { publishWidget } from './weatherWidget';
import { widgetEntries } from './widgetEntries';

const HOUR_MS = 3_600_000;

let tail: Promise<void> = Promise.resolve();

async function publish(location: GeoLocation, snapshot: WeatherSnapshot): Promise<void> {
  const { t } = i18n;
  const format = currentWeatherFormat();
  const city = location.name || t('cities.myLocation');
  const { rainAlerts } = useSettingsStore.getState().notifications;
  const rain = rainAlerts ? rainStatus(city, snapshot, t, format.clock(snapshot.timeZone)) : null;

  const steps: [string, () => void | Promise<void>][] = [
    ['widget', () => publishWidget(widgetEntries(city, snapshot, t, format))],
    ['rain activity', () => publishRain(rain, new Date(snapshot.current.time + HOUR_MS))],
    ['alerts', () => scheduleAlerts(city, snapshot, t, format)],
  ];
  for (const [name, step] of steps) {
    try {
      await step();
    } catch (error) {
      logger.warn(`Surface not updated: ${name}`, error);
    }
  }
}

/**
 * Sends a forecast to everything outside the app window: the widget, the rain activity and the
 * alerts. Calls run one after the other. An old forecast from the cache is ignored.
 */
export function updateSurfaces(location: GeoLocation, snapshot: WeatherSnapshot): Promise<void> {
  if (Date.now() - snapshot.current.time > HOUR_MS) return Promise.resolve();
  tail = tail.then(() => publish(location, snapshot));
  return tail;
}
