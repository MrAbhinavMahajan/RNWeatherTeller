import {
  cancelScheduledNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';
import type { TFunction } from 'i18next';

import type { WeatherSnapshot } from '@core/domain/weather';
import { ALERT_SLOTS, planAlerts, type AlertTimes, type PlannedAlert } from '@core/engines/alerts';
import { dayOf, snapshotAt } from '@core/engines/forecastAt';
import { buildHumanSummary } from '@core/engines/humanSummary';
import { formatHour, formatTime } from '@core/i18n/formatters';
import { summaryText } from '@core/i18n/weatherText';
import { permissions } from '@core/permissions';
import { ALERT_CHANNEL_ID, ensureAlertChannel } from '@core/permissions/adapters/notifications';
import { isUsable } from '@core/permissions/rules';
import { useSettingsStore } from '@core/settings/store';
import type { WeatherFormat } from '@core/settings/useFormattedWeather';
import { kvStorage } from '@core/storage/mmkv';

const TIMES_KEY = 'alertTimes';

function alertText(
  { kind, eventAt }: PlannedAlert,
  city: string,
  snapshot: WeatherSnapshot,
  t: TFunction,
  format: WeatherFormat,
): { title: string; body: string } {
  const clock = format.clock(snapshot.timeZone);
  const hour = formatHour(eventAt, clock);
  switch (kind) {
    case 'storm':
      return {
        title: t('alerts.severeTitle', { city }),
        body: t('summary.thunderstormAt', { time: hour }),
      };
    case 'wind':
      return {
        title: t('alerts.severeTitle', { city }),
        body: t('alerts.windBody', { time: hour }),
      };
    case 'rain':
      return {
        title: t('alerts.rainTitle', { city }),
        body: t('alerts.rainBody', { time: formatTime(eventAt, clock) }),
      };
    case 'morning': {
      const day = dayOf(snapshot.daily, eventAt);
      const moment = snapshotAt(snapshot, eventAt) ?? snapshot;
      const highLow = day && {
        high: format.temperature(day.maxC),
        low: format.temperature(day.minC),
      };
      return {
        title: t('alerts.morningTitle', { city }),
        body: [
          summaryText(t, buildHumanSummary(moment), clock),
          ...(highLow ? [t('hero.highLow', highLow)] : []),
        ].join('\n'),
      };
    }
  }
}

/** Makes the pending notifications equal to what the forecast and the settings call for. */
export async function scheduleAlerts(
  city: string,
  snapshot: WeatherSnapshot,
  t: TFunction,
  format: WeatherFormat,
): Promise<void> {
  const { notifications } = useSettingsStore.getState();
  const last = JSON.parse(kvStorage.getItem(TIMES_KEY) ?? '{}') as AlertTimes;
  const now = Date.now();
  const plan = planAlerts(snapshot, notifications, now, last);
  const allowed = plan.length > 0 && isUsable(await permissions.refresh('notifications'));
  if (allowed) await ensureAlertChannel();

  const times: AlertTimes = {};
  for (const slot of ALERT_SLOTS) {
    const alert = allowed ? plan.find((planned) => planned.slot === slot) : undefined;
    const shownAt = last[slot];
    if (alert) {
      await scheduleNotificationAsync({
        identifier: slot,
        content: alertText(alert, city, snapshot, t, format),
        trigger:
          alert.at <= now
            ? { channelId: ALERT_CHANNEL_ID }
            : {
                type: SchedulableTriggerInputTypes.DATE,
                date: alert.at,
                channelId: ALERT_CHANNEL_ID,
              },
      });
      times[slot] = alert.at;
    } else {
      await cancelScheduledNotificationAsync(slot);
      // Keeps the time of an alert that was shown. It starts the quiet period.
      if (shownAt !== undefined && shownAt <= now) times[slot] = shownAt;
    }
  }
  kvStorage.setItem(TIMES_KEY, JSON.stringify(times));
}
