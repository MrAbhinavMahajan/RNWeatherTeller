import { conditionFromWmo, toAirQuality, toSnapshot } from '../adapters/openMeteo';
import { openMeteoAirQualitySchema, openMeteoForecastSchema } from '../schemas';

const point = {
  temperature_2m: 18.4,
  apparent_temperature: 17.9,
  relative_humidity_2m: 61,
  weather_code: 2,
  wind_speed_10m: 12.3,
};

const response = {
  latitude: 47.38,
  longitude: 8.54,
  utc_offset_seconds: 7200,
  timezone: 'Europe/Zurich',
  current: {
    time: 1_781_524_800,
    interval: 900,
    ...point,
    wind_direction_10m: 225,
    uv_index: 4.2,
    is_day: 1,
  },
  hourly: {
    time: [1_781_521_200, 1_781_524_800],
    temperature_2m: [17, 18.4],
    apparent_temperature: [16.5, 17.9],
    relative_humidity_2m: [66, 61],
    weather_code: [61, 2],
    wind_speed_10m: [10, 12.3],
    precipitation_probability: [null, 35],
    uv_index: [null, 4.2],
  },
  daily: {
    time: [1_781_474_400],
    temperature_2m_max: [22.1],
    temperature_2m_min: [11.6],
    sunrise: [1_781_494_140],
    sunset: [1_781_551_380],
    weather_code: [80],
    precipitation_probability_max: [null],
  },
  minutely_15: {
    time: [1_781_524_800, 1_781_525_700],
    precipitation: [0, 0.4],
  },
};
const air = { us_aqi: 62, european_aqi: 48, pm2_5: 17.3, pm10: 24 };

describe('Open-Meteo adapter', () => {
  it('maps a valid response to the domain model', () => {
    const airQuality = toAirQuality(openMeteoAirQualitySchema.parse({ current: air }));
    const snapshot = toSnapshot(openMeteoForecastSchema.parse(response), airQuality);

    expect(snapshot.timeZone).toBe('Europe/Zurich');
    expect(snapshot.current).toEqual({
      time: 1_781_524_800_000,
      temperatureC: 18.4,
      apparentC: 17.9,
      humidityPct: 61,
      windKph: 12.3,
      windDirectionDeg: 225,
      uvIndex: 4.2,
      condition: 'partlyCloudy',
      isDay: true,
    });
    expect(snapshot.hourly[0]).toMatchObject({
      condition: 'rain',
      precipProbabilityPct: 0,
      uvIndex: 0,
    });
    expect(snapshot.daily[0]).toMatchObject({
      maxC: 22.1,
      sunrise: 1_781_494_140_000,
      condition: 'rain',
      precipProbabilityPct: 0,
    });
    expect(snapshot.nowcast).toEqual([
      { time: 1_781_524_800_000, precipMm: 0 },
      { time: 1_781_525_700_000, precipMm: 0.4 },
    ]);
    expect(snapshot.airQuality).toEqual({ usAqi: 62, europeanAqi: 48, pm25: 17.3, pm10: 24 });
  });

  it('reports no air quality when the provider returns null values', () => {
    const dto = openMeteoAirQualitySchema.parse({ current: { ...air, us_aqi: null } });
    expect(toAirQuality(dto)).toBeNull();
  });

  it('rejects a response with a missing or mistyped field', () => {
    const { timezone: _omitted, ...withoutZone } = response;
    expect(() => openMeteoForecastSchema.parse(withoutZone)).toThrow();
    expect(() =>
      openMeteoForecastSchema.parse({
        ...response,
        current: { ...response.current, temperature_2m: '18' },
      }),
    ).toThrow();
  });

  it('rejects a response with a short array', () => {
    const short = { ...response, hourly: { ...response.hourly, temperature_2m: [17] } };
    expect(() => toSnapshot(openMeteoForecastSchema.parse(short), null)).toThrow(
      'no value at index 1',
    );
  });

  it.each([
    [0, 'clear'],
    [3, 'overcast'],
    [48, 'fog'],
    [57, 'drizzle'],
    [67, 'rain'],
    [82, 'rain'],
    [77, 'snow'],
    [86, 'snow'],
    [99, 'thunderstorm'],
  ] as const)('maps WMO code %i to %s', (code, condition) => {
    expect(conditionFromWmo(code)).toBe(condition);
  });

  it('rejects an unknown WMO code', () => {
    expect(() => conditionFromWmo(4)).toThrow('Unknown WMO weather code: 4');
  });
});
