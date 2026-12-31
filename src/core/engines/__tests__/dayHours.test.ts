import { dayAt, HOUR, hourAt, NOON } from '../__fixtures__/weather';
import { hoursOfDay } from '../dayHours';

/** 00:00 today to 23:00 tomorrow. */
const hourly = Array.from({ length: 48 }, (_, i) => hourAt(i - 12));
const today = dayAt(0);
const tomorrow = dayAt(1);
const clockHours = (hours: { time: number }[]) =>
  hours.map((hour) => new Date(hour.time).getUTCHours());

describe('hoursOfDay', () => {
  it('returns each third hour of a coming day', () => {
    const hours = hoursOfDay(hourly, tomorrow, undefined, NOON);
    expect(clockHours(hours)).toEqual([0, 3, 6, 9, 12, 15, 18, 21]);
  });

  it('leaves out the hours of today that are over, on the same clock grid', () => {
    expect(clockHours(hoursOfDay(hourly, today, tomorrow.time, NOON))).toEqual([12, 15, 18, 21]);
    expect(clockHours(hoursOfDay(hourly, today, tomorrow.time, NOON + 11 * HOUR))).toEqual([]);
  });
});
