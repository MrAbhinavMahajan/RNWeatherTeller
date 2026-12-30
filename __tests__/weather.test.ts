import AbortControllerPolyfill from 'abort-controller';
import {formatDate, formatTime, weekday} from '../src/time';
import {fetchWeather, searchCities, toDailyForecasts} from '../src/weatherApi';

const IST_OFFSET_SECONDS = 19800;
const HOUR = 3600;
// 2026-12-30T00:00:00Z, a Wednesday.
const MIDNIGHT_UTC = Date.UTC(2026, 11, 30) / 1000;

// The Jest environment has no AbortController. React Native supplies this one at run time.
Object.assign(globalThis, {AbortController: AbortControllerPolyfill});

const {signal} = new AbortController();

const apiReading = (dt: number, temp = 20.6, icon = '01d') => ({
  dt,
  main: {temp, pressure: 1012, humidity: 65},
  weather: [{main: 'Clear', icon}],
});

const mockFetch = (ok: boolean, body: (url: string) => unknown) => {
  globalThis.fetch = jest.fn(async (url: string) => ({
    ok,
    status: ok ? 200 : 401,
    json: async () => body(url),
  })) as unknown as typeof fetch;
};

describe('time', () => {
  it('formats midnight, noon and the afternoon in 12-hour time', () => {
    expect(formatTime(MIDNIGHT_UTC + 5 * 60, 0)).toBe('12:05 am');
    expect(formatTime(MIDNIGHT_UTC + 12 * HOUR, 0)).toBe('12:00 pm');
    expect(formatTime(MIDNIGHT_UTC + 15 * HOUR + 9 * 60, 0)).toBe('03:09 pm');
  });

  it('uses the UTC offset of the place', () => {
    expect(formatTime(MIDNIGHT_UTC + HOUR, IST_OFFSET_SECONDS)).toBe(
      '06:30 am',
    );
    expect(formatDate(MIDNIGHT_UTC, IST_OFFSET_SECONDS)).toBe(
      'Wednesday, 30 Dec',
    );
    expect(weekday(MIDNIGHT_UTC + 19 * HOUR, IST_OFFSET_SECONDS)).toBe(
      'Thursday',
    );
  });
});

describe('toDailyForecasts', () => {
  it('gives the range of each local day and the condition nearest to noon', () => {
    // In IST, 06:00Z is 11:30 and 09:00Z is 14:30 on the same day. 21:00Z is 02:30 on the next day.
    const readings = [
      apiReading(MIDNIGHT_UTC + 3 * HOUR, 14, 'morning'),
      apiReading(MIDNIGHT_UTC + 6 * HOUR, 21, 'noon'),
      apiReading(MIDNIGHT_UTC + 9 * HOUR, 24, 'afternoon'),
      apiReading(MIDNIGHT_UTC + 21 * HOUR, 9, 'next-day'),
    ];

    expect(toDailyForecasts(readings, IST_OFFSET_SECONDS)).toEqual([
      {
        unixSeconds: MIDNIGHT_UTC + 6 * HOUR,
        minCelsius: 14,
        maxCelsius: 24,
        condition: 'Clear',
        icon: 'noon',
      },
      expect.objectContaining({minCelsius: 9, maxCelsius: 9, icon: 'next-day'}),
    ]);
  });
});

describe('fetchWeather', () => {
  const place = {latitude: 28.6, longitude: 77.2};
  const body = (url: string) =>
    url.includes('/forecast')
      ? {list: [apiReading(MIDNIGHT_UTC + 6 * HOUR)]}
      : {
          ...apiReading(MIDNIGHT_UTC),
          name: 'New Delhi',
          sys: {sunrise: MIDNIGHT_UTC + HOUR, sunset: MIDNIGHT_UTC + 12 * HOUR},
          timezone: IST_OFFSET_SECONDS,
        };

  it('combines the current weather and the forecast', async () => {
    mockFetch(true, body);

    await expect(fetchWeather(place, signal)).resolves.toEqual({
      placeName: 'New Delhi',
      celsius: 20.6,
      pressureHpa: 1012,
      humidityPercent: 65,
      condition: 'Clear',
      icon: '01d',
      sunriseUnixSeconds: MIDNIGHT_UTC + HOUR,
      sunsetUnixSeconds: MIDNIGHT_UTC + 12 * HOUR,
      utcOffsetSeconds: IST_OFFSET_SECONDS,
      daily: [expect.objectContaining({unixSeconds: MIDNIGHT_UTC + 6 * HOUR})],
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('prefers the name of the selected city', async () => {
    mockFetch(true, body);

    const weather = await fetchWeather({...place, name: 'Delhi'}, signal);

    expect(weather.placeName).toBe('Delhi');
  });

  it('rejects on an HTTP error', async () => {
    mockFetch(false, body);

    await expect(fetchWeather(place, signal)).rejects.toThrow('HTTP 401');
  });

  it('aborts a request that exceeds the timeout', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn(
      (_url: string, init: {signal: AbortSignal}) =>
        new Promise((_resolve, reject) =>
          init.signal.addEventListener('abort', () =>
            reject(new Error('Aborted')),
          ),
        ),
    ) as unknown as typeof fetch;

    const result = fetchWeather(place, signal);
    jest.advanceTimersByTime(10000);

    await expect(result).rejects.toThrow('Aborted');
    jest.useRealTimers();
  });
});

describe('searchCities', () => {
  it('encodes the text and maps the results', async () => {
    mockFetch(true, () => [
      {
        name: 'São Paulo',
        lat: -23.55,
        lon: -46.63,
        country: 'BR',
        state: 'São Paulo',
      },
      {name: 'Singapore', lat: 1.29, lon: 103.85, country: 'SG'},
    ]);

    await expect(searchCities('são p', signal)).resolves.toEqual([
      {
        name: 'São Paulo',
        region: 'São Paulo, BR',
        latitude: -23.55,
        longitude: -46.63,
      },
      {name: 'Singapore', region: 'SG', latitude: 1.29, longitude: 103.85},
    ]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('q=s%C3%A3o%20p&limit=5'),
      expect.anything(),
    );
  });
});
