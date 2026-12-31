import * as mockNotifications from 'expo-notifications';

import { DEFAULT_SETTINGS } from '@core/domain/settings';
import type { WeatherSnapshot } from '@core/domain/weather';
import { dayAt, HOUR, hourAt, NOON, snapshotWith } from '@core/engines/__fixtures__/weather';
import { i18n, initI18n } from '@core/i18n';
import { permissions } from '@core/permissions';
import { useSettingsStore } from '@core/settings/store';
import { currentWeatherFormat } from '@core/settings/useFormattedWeather';
import { contrastRatio, parseHex, WCAG_AA } from '@core/theme/contrast';

import { scheduleAlerts } from '../alertScheduler';
import { rainStatus } from '../rainStatus';
import { widgetEntries } from '../widgetEntries';

const mockStorage = new Map<string, string>();
jest.mock('@core/storage/mmkv', () => ({
  kvStorage: {
    getItem: (key: string) => mockStorage.get(key) ?? null,
    setItem: (key: string, value: string) => mockStorage.set(key, value),
    removeItem: (key: string) => mockStorage.delete(key),
  },
}));
jest.mock('@core/settings/device', () => ({
  deviceLocale: () => ({
    languageCodes: ['en'],
    regionCode: 'CH',
    temperatureUnit: 'celsius',
    uses24hourClock: true,
  }),
}));
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  IosAuthorizationStatus: {},
  AndroidImportance: {},
  scheduleNotificationAsync: jest.fn(async () => ''),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
}));

const schedule = jest.mocked(mockNotifications.scheduleNotificationAsync);
const cancel = jest.mocked(mockNotifications.cancelScheduledNotificationAsync);

const snapshot: WeatherSnapshot = {
  ...snapshotWith(
    {},
    Array.from({ length: 48 }, (_, i) =>
      hourAt(i, i === 3 ? { condition: 'thunderstorm', temperatureC: 17 } : {}),
    ),
  ),
  daily: [dayAt(-1), dayAt(0), dayAt(1, { maxC: 26 })],
};

initI18n('en');
beforeEach(() => {
  jest.useFakeTimers({ now: NOON });
  mockStorage.clear();
  schedule.mockClear();
  cancel.mockClear();
  useSettingsStore.setState(DEFAULT_SETTINGS);
});
afterEach(() => jest.useRealTimers());

describe('widgetEntries', () => {
  const entries = widgetEntries('Zürich', snapshot, i18n.t, currentWeatherFormat());

  it('holds final text for now and each of the next 24 hours', () => {
    expect(entries).toHaveLength(25);
    expect(entries[0]).toEqual({
      date: new Date(NOON),
      props: expect.objectContaining({
        city: 'Zürich',
        temperature: '20°',
        highLow: 'H 20° · L 10°',
        summary: 'Thunderstorm around 17:00. Plan to be indoors.',
      }),
    });
    expect(entries[0]?.props.hours.map((hour) => hour.time)).toEqual([
      '15:00',
      '16:00',
      '17:00',
      '18:00',
      '19:00',
    ]);
    expect(entries[3]?.props).toMatchObject({
      temperature: '17°',
      summary: 'Thunderstorm now. Stay indoors.',
    });
    expect(entries[20]?.props.highLow).toBe('H 26° · L 10°');
  });

  it('gives AA contrast on both ends of each gradient', () => {
    for (const { props } of entries) {
      for (const color of [props.top, props.bottom]) {
        expect(contrastRatio(parseHex(props.ink), parseHex(color))).toBeGreaterThanOrEqual(WCAG_AA);
      }
    }
  });
});

describe('rainStatus', () => {
  const clock = { timeZone: 'Europe/Zurich', locale: 'en-CH', hour12: false };
  const status = (...mm: number[]) =>
    rainStatus(
      'Zürich',
      { ...snapshot, nowcast: mm.map((precipMm, i) => ({ time: NOON + i * 900_000, precipMm })) },
      i18n.t,
      clock,
    );

  it('uses clock times, which stay true while the app sleeps', () => {
    expect(status(0, 0, 1, 1)).toEqual({ city: 'Zürich', text: 'Rain from 14:30', time: '14:30' });
    expect(status(1, 0, 0, 0)?.text).toBe('Rain until 14:15');
    expect(status(1, 1, 1, 1)).toMatchObject({ text: 'Rain now', time: '' });
    expect(status(0, 0, 0, 0)).toBeNull();
  });
});

describe('scheduleAlerts', () => {
  const run = () => scheduleAlerts('Zürich', snapshot, i18n.t, currentWeatherFormat());
  const allow = (state: 'granted' | 'blocked') =>
    jest.spyOn(permissions, 'refresh').mockResolvedValue(state);

  it('schedules the plan, and clears the slots that the plan does not use', async () => {
    allow('granted');
    useSettingsStore.getState().updateNotifications({ severeAlerts: true });
    await run();
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule).toHaveBeenCalledWith({
      identifier: 'severe',
      content: {
        title: 'Severe weather in Zürich',
        body: 'Thunderstorm around 17:00. Plan to be indoors.',
      },
      trigger: { type: 'date', date: NOON + 2 * HOUR, channelId: 'weather-alerts' },
    });
    expect(cancel.mock.calls.flat()).toEqual(['morning.0', 'morning.1', 'morning.2', 'rain']);
  });

  it('does not repeat an alert that was shown', async () => {
    allow('granted');
    useSettingsStore.getState().updateNotifications({ severeAlerts: true });
    await run();
    jest.setSystemTime(NOON + 2.5 * HOUR);
    await run();
    await run();
    expect(schedule).toHaveBeenCalledTimes(1);
  });

  it('schedules nothing without permission', async () => {
    allow('blocked');
    useSettingsStore.getState().updateNotifications({ severeAlerts: true });
    await run();
    expect(schedule).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(5);
  });
});
