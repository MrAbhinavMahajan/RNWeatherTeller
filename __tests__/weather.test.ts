import {
  formatDeviceTime,
  formatTimeAtUtcOffset,
  weekdayAtUtcOffset,
} from '../src/time';
import {fetchWeather, toDailyReadings} from '../src/weatherApi';

const IST_OFFSET_SECONDS = 19800;
const HOUR = 3600;
// 2026-12-30T00:00:00Z, a Wednesday.
const MIDNIGHT_UTC = Date.UTC(2026, 11, 30) / 1000;

const apiReading = (dt: number, icon = '01d') => ({
  dt,
  main: {temp: 20.6, pressure: 1012, humidity: 65},
  weather: [{main: 'Clear', icon}],
});

describe('time', () => {
  it('formats midnight and noon in 12-hour time', () => {
    expect(formatDeviceTime(new Date(2026, 0, 1, 0, 5))).toBe('12:05 am');
    expect(formatDeviceTime(new Date(2026, 0, 1, 12, 0))).toBe('12:00 pm');
    expect(formatDeviceTime(new Date(2026, 0, 1, 15, 9))).toBe('03:09 pm');
  });

  it('formats a Unix time at the UTC offset of the location', () => {
    expect(formatTimeAtUtcOffset(MIDNIGHT_UTC + HOUR, IST_OFFSET_SECONDS)).toBe(
      '06:30 am',
    );
    expect(
      weekdayAtUtcOffset(MIDNIGHT_UTC + 19 * HOUR, IST_OFFSET_SECONDS),
    ).toBe('Thursday');
  });
});

describe('toDailyReadings', () => {
  it('keeps the reading nearest to local noon for each local day', () => {
    // In IST, 06:00Z is 11:30 and 09:00Z is 14:30 on the same day. 21:00Z is 02:30 on the next day.
    const readings = [
      apiReading(MIDNIGHT_UTC + 3 * HOUR, 'morning'),
      apiReading(MIDNIGHT_UTC + 6 * HOUR, 'noon'),
      apiReading(MIDNIGHT_UTC + 9 * HOUR, 'afternoon'),
      apiReading(MIDNIGHT_UTC + 21 * HOUR, 'next-day'),
    ];

    expect(
      toDailyReadings(readings, IST_OFFSET_SECONDS).map(r => r.icon),
    ).toEqual(['noon', 'next-day']);
  });
});

describe('fetchWeather', () => {
  const signal = {aborted: false} as AbortSignal;
  const coordinates = {latitude: 28.6, longitude: 77.2};

  const mockFetch = (ok: boolean) => {
    globalThis.fetch = jest.fn(async (url: string) => ({
      ok,
      status: ok ? 200 : 401,
      json: async () =>
        url.includes('/forecast')
          ? {list: [apiReading(MIDNIGHT_UTC + 6 * HOUR)]}
          : {
              ...apiReading(MIDNIGHT_UTC),
              sys: {
                sunrise: MIDNIGHT_UTC + HOUR,
                sunset: MIDNIGHT_UTC + 12 * HOUR,
              },
              timezone: IST_OFFSET_SECONDS,
            },
    })) as unknown as typeof fetch;
  };

  it('combines the current weather and the forecast', async () => {
    mockFetch(true);

    await expect(fetchWeather(coordinates, signal)).resolves.toEqual({
      current: {
        unixSeconds: MIDNIGHT_UTC,
        celsius: 20.6,
        pressureHpa: 1012,
        humidityPercent: 65,
        condition: 'Clear',
        icon: '01d',
      },
      sunriseUnixSeconds: MIDNIGHT_UTC + HOUR,
      sunsetUnixSeconds: MIDNIGHT_UTC + 12 * HOUR,
      utcOffsetSeconds: IST_OFFSET_SECONDS,
      daily: [expect.objectContaining({unixSeconds: MIDNIGHT_UTC + 6 * HOUR})],
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('rejects on an HTTP error', async () => {
    mockFetch(false);

    await expect(fetchWeather(coordinates, signal)).rejects.toThrow('HTTP 401');
  });
});
