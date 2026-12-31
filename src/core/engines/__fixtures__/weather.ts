import type {
  CurrentWeather,
  DailyPoint,
  HourlyPoint,
  WeatherSnapshot,
} from '@core/domain/weather';

export const HOUR = 3_600_000;
/** 2026-06-15 12:00 UTC. */
export const NOON = Date.UTC(2026, 5, 15, 12);

const calm: CurrentWeather = {
  time: NOON,
  temperatureC: 20,
  apparentC: 20,
  humidityPct: 50,
  windKph: 5,
  uvIndex: 3,
  condition: 'clear',
  isDay: true,
  windDirectionDeg: 270,
};

export function hourAt(offsetHours: number, overrides: Partial<HourlyPoint> = {}): HourlyPoint {
  const { isDay: _isDay, windDirectionDeg: _direction, ...point } = calm;
  return { ...point, precipProbabilityPct: 0, ...overrides, time: NOON + offsetHours * HOUR };
}

export function snapshotWith(
  current: Partial<CurrentWeather> = {},
  hourly: HourlyPoint[] = [],
): WeatherSnapshot {
  return {
    timeZone: 'Europe/Zurich',
    current: { ...calm, ...current },
    hourly,
    daily: [],
    nowcast: [],
    airQuality: null,
  };
}

const DAY = 24 * HOUR;

/** Sunrise at 06:00 UTC and sunset at 18:00 UTC. */
export function dayAt(offsetDays: number, overrides: Partial<DailyPoint> = {}): DailyPoint {
  return {
    time: NOON - 12 * HOUR + offsetDays * DAY,
    minC: 10,
    maxC: 20,
    sunrise: NOON - 6 * HOUR + offsetDays * DAY,
    sunset: NOON + 6 * HOUR + offsetDays * DAY,
    condition: 'clear',
    precipProbabilityPct: 0,
    ...overrides,
  };
}
