export type ConditionKind =
  | 'clear'
  | 'partlyCloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm';

export interface GeoLocation {
  id: string;
  name: string;
  /** Region and country, to tell cities with the same name apart. */
  detail: string;
  latitude: number;
  longitude: number;
}

/** All `time` values are epoch milliseconds (UTC). */
export interface WeatherPoint {
  time: number;
  temperatureC: number;
  apparentC: number;
  humidityPct: number;
  windKph: number;
  uvIndex: number;
  condition: ConditionKind;
}

export interface CurrentWeather extends WeatherPoint {
  isDay: boolean;
  /** Direction the wind comes from. 0 = north, 90 = east. */
  windDirectionDeg: number;
}

export interface HourlyPoint extends WeatherPoint {
  precipProbabilityPct: number;
}

export interface DailyPoint {
  time: number;
  minC: number;
  maxC: number;
  sunrise: number;
  sunset: number;
  condition: ConditionKind;
  precipProbabilityPct: number;
}

/** Precipitation sum for the 15 minutes that end at `time`. */
export interface NowcastPoint {
  time: number;
  precipMm: number;
}

export interface AirQuality {
  /** US EPA index, 0 to 500. */
  usAqi: number;
  /** European index. Above 100 is the worst band. */
  europeanAqi: number;
  pm25: number;
  pm10: number;
}

export interface WeatherSnapshot {
  /** IANA zone of the location, for example `Europe/Zurich`. */
  timeZone: string;
  current: CurrentWeather;
  /** Starts at 00:00 yesterday, city-local. */
  hourly: HourlyPoint[];
  /** Yesterday, then 7 days from today. */
  daily: DailyPoint[];
  /** The next 60 minutes, in 15-minute steps. */
  nowcast: NowcastPoint[];
  /** Null when the provider has no air-quality data for the location. */
  airQuality: AirQuality | null;
}
