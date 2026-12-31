import type { AirQuality, ConditionKind, GeoLocation, WeatherSnapshot } from '@core/domain/weather';

import type { WeatherProvider } from '../ports';
import {
  openMeteoAirQualitySchema,
  openMeteoForecastSchema,
  type OpenMeteoAirQuality,
  type OpenMeteoForecast,
} from '../schemas';

const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const POINT_FIELDS =
  'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,uv_index';

/** WMO 4677 codes, as Open-Meteo reports them. */
export function conditionFromWmo(code: number): ConditionKind {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'thunderstorm';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  throw new Error(`Unknown WMO weather code: ${code}`);
}

export function toAirQuality(dto: OpenMeteoAirQuality): AirQuality | null {
  const { us_aqi: usAqi, european_aqi: europeanAqi, pm2_5: pm25, pm10 } = dto.current;
  if (usAqi === null || europeanAqi === null || pm25 === null || pm10 === null) return null;
  return { usAqi, europeanAqi, pm25, pm10 };
}

/** The arrays of a response are parallel. A short one is a broken response, not missing weather. */
function at<T>(values: readonly T[], index: number): T {
  const value = values[index];
  if (value === undefined) {
    throw new Error(`Open-Meteo returned a short array: no value at index ${index}`);
  }
  return value;
}

export function toSnapshot(dto: OpenMeteoForecast, airQuality: AirQuality | null): WeatherSnapshot {
  const { current, hourly, daily, minutely_15: minutely } = dto;
  return {
    timeZone: dto.timezone,
    current: {
      time: current.time * 1000,
      temperatureC: current.temperature_2m,
      apparentC: current.apparent_temperature,
      humidityPct: current.relative_humidity_2m,
      windKph: current.wind_speed_10m,
      windDirectionDeg: current.wind_direction_10m,
      uvIndex: current.uv_index ?? 0,
      condition: conditionFromWmo(current.weather_code),
      isDay: current.is_day === 1,
    },
    hourly: hourly.time.map((time, i) => ({
      time: time * 1000,
      temperatureC: at(hourly.temperature_2m, i),
      apparentC: at(hourly.apparent_temperature, i),
      humidityPct: at(hourly.relative_humidity_2m, i),
      windKph: at(hourly.wind_speed_10m, i),
      uvIndex: at(hourly.uv_index, i) ?? 0,
      condition: conditionFromWmo(at(hourly.weather_code, i)),
      precipProbabilityPct: at(hourly.precipitation_probability, i) ?? 0,
    })),
    daily: daily.time.map((time, i) => ({
      time: time * 1000,
      minC: at(daily.temperature_2m_min, i),
      maxC: at(daily.temperature_2m_max, i),
      sunrise: at(daily.sunrise, i) * 1000,
      sunset: at(daily.sunset, i) * 1000,
      condition: conditionFromWmo(at(daily.weather_code, i)),
      precipProbabilityPct: at(daily.precipitation_probability_max, i) ?? 0,
    })),
    nowcast: minutely.time.map((time, i) => ({
      time: time * 1000,
      precipMm: at(minutely.precipitation, i) ?? 0,
    })),
    airQuality,
  };
}

export async function getJson(
  endpoint: string,
  params: Record<string, string>,
  signal?: AbortSignal,
) {
  const response = await fetch(`${endpoint}?${new URLSearchParams(params)}`, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed: HTTP ${response.status}`);
  }
  return response.json();
}

async function getAirQuality(
  location: GeoLocation,
  signal?: AbortSignal,
): Promise<AirQuality | null> {
  const json = await getJson(
    AIR_QUALITY_ENDPOINT,
    {
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current: 'us_aqi,european_aqi,pm2_5,pm10',
    },
    signal,
  );
  return toAirQuality(openMeteoAirQualitySchema.parse(json));
}

export const openMeteoProvider: WeatherProvider = {
  async getSnapshot(location, signal) {
    const forecast = getJson(
      FORECAST_ENDPOINT,
      {
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        current: `${POINT_FIELDS},wind_direction_10m,is_day`,
        hourly: `${POINT_FIELDS},precipitation_probability`,
        daily:
          'temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code,precipitation_probability_max',
        minutely_15: 'precipitation',
        forecast_minutely_15: '4',
        past_days: '1',
        forecast_days: '7',
        timezone: 'auto',
        timeformat: 'unixtime',
      },
      signal,
    );
    // Air quality is a second service. Its failure must not hide the forecast.
    const airQuality = getAirQuality(location, signal).catch(() => null);
    return toSnapshot(openMeteoForecastSchema.parse(await forecast), await airQuality);
  },
};
