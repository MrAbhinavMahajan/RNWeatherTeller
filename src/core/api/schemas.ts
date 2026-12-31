import { z } from 'zod';

const numbers = z.array(z.number());
/** Open-Meteo returns null for hours that a model does not cover. */
const sparseNumbers = z.array(z.number().nullable());

export const openMeteoForecastSchema = z.object({
  timezone: z.string(),
  current: z.object({
    time: z.number(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    weather_code: z.number(),
    wind_speed_10m: z.number(),
    wind_direction_10m: z.number(),
    uv_index: z.number().nullable(),
    is_day: z.number(),
  }),
  hourly: z.object({
    time: numbers,
    temperature_2m: numbers,
    apparent_temperature: numbers,
    relative_humidity_2m: numbers,
    weather_code: numbers,
    wind_speed_10m: numbers,
    precipitation_probability: sparseNumbers,
    uv_index: sparseNumbers,
  }),
  daily: z.object({
    time: numbers,
    temperature_2m_max: numbers,
    temperature_2m_min: numbers,
    sunrise: numbers,
    sunset: numbers,
    weather_code: numbers,
    precipitation_probability_max: sparseNumbers,
  }),
  minutely_15: z.object({
    time: numbers,
    precipitation: sparseNumbers,
  }),
});

export const openMeteoAirQualitySchema = z.object({
  current: z.object({
    us_aqi: z.number().nullable(),
    european_aqi: z.number().nullable(),
    pm2_5: z.number().nullable(),
    pm10: z.number().nullable(),
  }),
});

export const openMeteoGeocodingSchema = z.object({
  /** Absent when there is no match. */
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        country: z.string().optional(),
      }),
    )
    .optional(),
});

export const geoJsSchema = z.object({
  city: z.string().default(''),
  region: z.string().optional(),
  country: z.string().optional(),
  // Strings such as "47.3769". An unknown address gives "nil", which fails here.
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
});

export type OpenMeteoForecast = z.infer<typeof openMeteoForecastSchema>;
export type OpenMeteoAirQuality = z.infer<typeof openMeteoAirQualitySchema>;
export type OpenMeteoGeocoding = z.infer<typeof openMeteoGeocodingSchema>;
