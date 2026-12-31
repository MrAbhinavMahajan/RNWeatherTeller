import type { DailyPoint, HourlyPoint } from '@core/domain/weather';

const HOUR_MS = 3_600_000;

/** Every `step`th hour of a city-local day, without the hours that are over. */
export function hoursOfDay(
  hourly: HourlyPoint[],
  day: DailyPoint,
  /** Start of the next day. Absent for the last day of the forecast. */
  nextDayMs: number | undefined,
  nowMs: number,
  step = 3,
): HourlyPoint[] {
  const end = nextDayMs ?? Infinity;
  return hourly
    .filter((hour) => hour.time >= day.time && hour.time < end)
    .filter((hour, index) => index % step === 0 && hour.time > nowMs - HOUR_MS);
}
