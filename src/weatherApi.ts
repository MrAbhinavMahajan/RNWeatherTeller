import {OPEN_WEATHER_API_KEY} from './config';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const SECONDS_PER_DAY = 86400;

export type Coordinates = {latitude: number; longitude: number};

export type Reading = {
  unixSeconds: number;
  celsius: number;
  pressureHpa: number;
  humidityPercent: number;
  condition: string;
  icon: string;
};

export type Weather = {
  current: Reading;
  sunriseUnixSeconds: number;
  sunsetUnixSeconds: number;
  utcOffsetSeconds: number;
  daily: Reading[];
};

type ApiReading = {
  dt: number;
  main: {temp: number; pressure: number; humidity: number};
  weather: {main: string; icon: string}[];
};

type ApiCurrent = ApiReading & {
  sys: {sunrise: number; sunset: number};
  timezone: number;
};

type ApiForecast = {list: ApiReading[]};

const toReading = ({dt, main, weather}: ApiReading): Reading => ({
  unixSeconds: dt,
  celsius: main.temp,
  pressureHpa: main.pressure,
  humidityPercent: main.humidity,
  condition: weather[0].main,
  icon: weather[0].icon,
});

/** Keeps one reading for each local day: the reading nearest to local noon. */
export function toDailyReadings(
  readings: ApiReading[],
  utcOffsetSeconds: number,
): Reading[] {
  const secondsFromNoon = ({dt}: ApiReading) =>
    Math.abs(((dt + utcOffsetSeconds) % SECONDS_PER_DAY) - SECONDS_PER_DAY / 2);

  const nearestNoonByDay = new Map<number, ApiReading>();
  for (const reading of readings) {
    const day = Math.floor((reading.dt + utcOffsetSeconds) / SECONDS_PER_DAY);
    const nearest = nearestNoonByDay.get(day);
    if (!nearest || secondsFromNoon(reading) < secondsFromNoon(nearest)) {
      nearestNoonByDay.set(day, reading);
    }
  }
  return Array.from(nearestNoonByDay.values(), toReading);
}

async function getJson<T>(
  endpoint: 'weather' | 'forecast',
  {latitude, longitude}: Coordinates,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `${BASE_URL}/${endpoint}?lat=${latitude}&lon=${longitude}&units=metric&appid=${OPEN_WEATHER_API_KEY}`,
    {signal},
  );
  if (!response.ok) {
    throw new Error(
      `OpenWeather ${endpoint} request failed (HTTP ${response.status})`,
    );
  }
  return response.json();
}

export async function fetchWeather(
  coordinates: Coordinates,
  signal: AbortSignal,
): Promise<Weather> {
  const [current, forecast] = await Promise.all([
    getJson<ApiCurrent>('weather', coordinates, signal),
    getJson<ApiForecast>('forecast', coordinates, signal),
  ]);

  return {
    current: toReading(current),
    sunriseUnixSeconds: current.sys.sunrise,
    sunsetUnixSeconds: current.sys.sunset,
    utcOffsetSeconds: current.timezone,
    daily: toDailyReadings(forecast.list, current.timezone),
  };
}
