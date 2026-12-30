import {OPEN_WEATHER_API_KEY} from './config';

const API_URL = 'https://api.openweathermap.org';
const SECONDS_PER_DAY = 86400;
const MAX_CITY_RESULTS = 5;
const REQUEST_TIMEOUT_MS = 10000;

export type Coordinates = {latitude: number; longitude: number};

/** `name` is absent for the device location. */
export type Place = Coordinates & {name?: string};

export type City = Coordinates & {name: string; region: string};

export type DailyForecast = {
  unixSeconds: number;
  minCelsius: number;
  maxCelsius: number;
  condition: string;
  icon: string;
};

export type Weather = {
  placeName: string;
  celsius: number;
  pressureHpa: number;
  humidityPercent: number;
  condition: string;
  icon: string;
  sunriseUnixSeconds: number;
  sunsetUnixSeconds: number;
  utcOffsetSeconds: number;
  daily: DailyForecast[];
};

type ApiReading = {
  dt: number;
  main: {temp: number; pressure: number; humidity: number};
  weather: {main: string; icon: string}[];
};

type ApiCurrent = ApiReading & {
  name: string;
  sys: {sunrise: number; sunset: number};
  timezone: number;
};

type ApiForecast = {list: ApiReading[]};

type ApiCity = {
  name: string;
  lat: number;
  lon: number;
  country: string;
  state?: string;
};

/**
 * Gives one forecast for each local day: the temperature range of the day,
 * with the condition of the reading nearest to local noon.
 */
export function toDailyForecasts(
  readings: ApiReading[],
  utcOffsetSeconds: number,
): DailyForecast[] {
  const secondsFromNoon = ({dt}: ApiReading) =>
    Math.abs(((dt + utcOffsetSeconds) % SECONDS_PER_DAY) - SECONDS_PER_DAY / 2);

  const days = new Map<number, {noon: ApiReading; min: number; max: number}>();
  for (const reading of readings) {
    const {temp} = reading.main;
    const key = Math.floor((reading.dt + utcOffsetSeconds) / SECONDS_PER_DAY);
    const day = days.get(key);
    if (!day) {
      days.set(key, {noon: reading, min: temp, max: temp});
      continue;
    }
    day.min = Math.min(day.min, temp);
    day.max = Math.max(day.max, temp);
    if (secondsFromNoon(reading) < secondsFromNoon(day.noon)) {
      day.noon = reading;
    }
  }

  return Array.from(days.values(), ({noon, min, max}) => ({
    unixSeconds: noon.dt,
    minCelsius: min,
    maxCelsius: max,
    condition: noon.weather[0].main,
    icon: noon.weather[0].icon,
  }));
}

/** Rejects when the caller aborts or when the request exceeds the timeout. */
async function getJson<T>(
  path: string,
  query: string,
  signal: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${API_URL}/${path}?${query}&appid=${OPEN_WEATHER_API_KEY}`,
      {signal: controller.signal},
    );
    if (!response.ok) {
      throw new Error(`OpenWeather ${path} failed (HTTP ${response.status})`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

export async function fetchWeather(
  {latitude, longitude, name}: Place,
  signal: AbortSignal,
): Promise<Weather> {
  const query = `lat=${latitude}&lon=${longitude}&units=metric`;
  const [current, forecast] = await Promise.all([
    getJson<ApiCurrent>('data/2.5/weather', query, signal),
    getJson<ApiForecast>('data/2.5/forecast', query, signal),
  ]);

  return {
    placeName: name ?? current.name,
    celsius: current.main.temp,
    pressureHpa: current.main.pressure,
    humidityPercent: current.main.humidity,
    condition: current.weather[0].main,
    icon: current.weather[0].icon,
    sunriseUnixSeconds: current.sys.sunrise,
    sunsetUnixSeconds: current.sys.sunset,
    utcOffsetSeconds: current.timezone,
    daily: toDailyForecasts(forecast.list, current.timezone),
  };
}

export async function searchCities(
  text: string,
  signal: AbortSignal,
): Promise<City[]> {
  const cities = await getJson<ApiCity[]>(
    'geo/1.0/direct',
    `q=${encodeURIComponent(text)}&limit=${MAX_CITY_RESULTS}`,
    signal,
  );

  return cities.map(({name, lat, lon, state, country}) => ({
    name,
    region: [state, country].filter(Boolean).join(', '),
    latitude: lat,
    longitude: lon,
  }));
}
