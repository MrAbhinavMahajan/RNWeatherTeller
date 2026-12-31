import type { Settings } from '@core/domain/settings';
import type { HourlyPoint, WeatherSnapshot } from '@core/domain/weather';

import { dayAt, HOUR, hourAt, NOON, snapshotWith } from '../__fixtures__/weather';
import { planAlerts, type AlertTimes } from '../alerts';
import { catchUp, snapshotAt } from '../forecastAt';

const MINUTE = 60_000;
const ON: Settings['notifications'] = {
  morningBriefing: true,
  morningTime: '07:30',
  rainAlerts: true,
  severeAlerts: true,
};
const OFF = { ...ON, morningBriefing: false, rainAlerts: false, severeAlerts: false };
/** Midday on the device clock, in any time zone. */
const midday = new Date(2026, 5, 15, 12).getTime();
const shift = midday - NOON;

/** 60 dry hours, with changes at some hours from now. The clock of the device is at midday. */
function forecast(changes: Record<number, Partial<HourlyPoint>> = {}): WeatherSnapshot {
  const base = snapshotWith(
    {},
    Array.from({ length: 60 }, (_, i) => hourAt(i, changes[i])),
  );
  return {
    ...base,
    current: { ...base.current, time: midday },
    hourly: base.hourly.map((hour) => ({ ...hour, time: hour.time + shift })),
    daily: [-1, 0, 1, 2, 3].map((day) => {
      const point = dayAt(day);
      return {
        ...point,
        time: point.time + shift,
        sunrise: point.sunrise + shift,
        sunset: point.sunset + shift,
      };
    }),
  };
}
const RAIN = { condition: 'rain', precipProbabilityPct: 80 } as const;
const STORM = { condition: 'thunderstorm', precipProbabilityPct: 90 } as const;
const plan = (
  snapshot: WeatherSnapshot,
  settings: Partial<Settings['notifications']> = {},
  last: AlertTimes = {},
) => planAlerts(snapshot, { ...OFF, ...settings }, midday, last);

describe('snapshotAt', () => {
  it('moves the current weather to a forecast hour, with the correct daylight', () => {
    const night = snapshotAt(forecast({ 12: { temperatureC: 9 } }), midday + 12.5 * HOUR);
    expect(night?.current).toMatchObject({ temperatureC: 9, isDay: false });
  });

  it('gives null after the end of the forecast', () => {
    expect(snapshotAt(forecast(), midday + 61 * HOUR)).toBeNull();
  });
});

describe('catchUp', () => {
  it('moves an old forecast to the present hour, and drops the nowcast that is over', () => {
    const old = {
      ...forecast({ 6: { temperatureC: 11 } }),
      nowcast: [{ time: midday + 15 * MINUTE, precipMm: 1 }],
    };
    const caughtUp = catchUp(old, midday + 6.2 * HOUR);
    expect(caughtUp.current).toMatchObject({ temperatureC: 11, time: midday + 6.2 * HOUR });
    expect(caughtUp.nowcast).toEqual([]);
  });

  it('keeps a recent forecast, and one that is too old to know the present', () => {
    expect(catchUp(forecast(), midday + 0.5 * HOUR).current.time).toBe(midday);
    expect(catchUp(forecast(), midday + 90 * HOUR).current.time).toBe(midday);
  });
});

describe('planAlerts', () => {
  it('plans nothing when all alerts are off', () => {
    expect(plan(forecast({ 3: RAIN, 5: STORM }))).toEqual([]);
  });

  it('plans a briefing for each coming morning that the forecast reaches', () => {
    const alerts = plan(forecast(), { morningBriefing: true });
    expect(alerts.map(({ slot }) => slot)).toEqual(['morning.0', 'morning.1']);
    expect(alerts.map(({ at }) => new Date(at).toTimeString().slice(0, 5))).toEqual([
      '07:30',
      '07:30',
    ]);
    expect(new Date(alerts[0]?.at ?? 0).getDate()).toBe(16);
  });

  it('warns 30 minutes before rain, and not for a low chance', () => {
    expect(plan(forecast({ 3: RAIN }), { rainAlerts: true })).toEqual([
      {
        slot: 'rain',
        kind: 'rain',
        at: midday + 2.5 * HOUR,
        eventAt: midday + 3 * HOUR,
      },
    ]);
    const unlikely = forecast({ 3: { ...RAIN, precipProbabilityPct: 40 } });
    expect(plan(unlikely, { rainAlerts: true })).toEqual([]);
  });

  it('uses the nowcast for rain in the next hour, and warns at once', () => {
    const nowcast = [0, 0.4, 0.4, 0.4].map((precipMm, i) => ({
      time: midday + i * 15 * MINUTE,
      precipMm,
    }));
    expect(plan({ ...forecast(), nowcast }, { rainAlerts: true })).toMatchObject([
      { at: midday, eventAt: midday + 15 * MINUTE },
    ]);
  });

  it('stays silent when it rains already, and at night', () => {
    const wet = forecast({ 3: RAIN });
    const raining = { ...wet, current: { ...wet.current, condition: 'rain' as const } };
    expect(plan(raining, { rainAlerts: true })).toEqual([]);
    expect(plan(forecast({ 11: RAIN }), { rainAlerts: true })).toEqual([]);
  });

  it('sends one alert when a storm brings the rain', () => {
    const alerts = plan(forecast({ 3: RAIN, 4: STORM }), { rainAlerts: true, severeAlerts: true });
    expect(alerts).toEqual([
      { slot: 'severe', kind: 'storm', at: midday + 3 * HOUR, eventAt: midday + 4 * HOUR },
    ]);
    expect(plan(forecast({ 15: { windKph: 90 } }), { severeAlerts: true })).toMatchObject([
      { kind: 'wind' },
    ]);
  });

  it('does not repeat an alert within 6 hours, but moves one that was not shown yet', () => {
    const rain = forecast({ 3: RAIN });
    expect(plan(rain, { rainAlerts: true }, { rain: midday - HOUR })).toEqual([]);
    expect(plan(rain, { rainAlerts: true }, { rain: midday - 7 * HOUR })).toHaveLength(1);
    expect(plan(rain, { rainAlerts: true }, { rain: midday + HOUR })).toHaveLength(1);
  });
});
