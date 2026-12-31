import { dayAt, HOUR, NOON, snapshotWith } from '../__fixtures__/weather';
import { rankBentoCards } from '../bentoRanking';
import { describeNowcast } from '../rainNowcast';
import { aqiReading, indiaAqi } from '../aqiMapper';
import { cardinalDirection, uvReading } from '../scales';
import { msToGoldenHour, sunEvents } from '../sun';

const nowcast = (...mm: number[]) =>
  mm.map((precipMm, i) => ({ time: NOON + i * 15 * 60_000, precipMm }));
const daily = [dayAt(-1), dayAt(0), dayAt(1)];

describe('describeNowcast', () => {
  it('returns a key, and the minutes as a count for the plural form', () => {
    expect(describeNowcast(nowcast(0, 0, 0, 0))).toEqual({ key: 'rain.none', active: false });
    expect(describeNowcast(nowcast(0, 0.05, 0.6, 1))).toEqual({
      key: 'rain.startsIn',
      count: 30,
      active: true,
    });
    expect(describeNowcast(nowcast(0.4, 0.2, 0, 0))).toEqual({
      key: 'rain.stopsIn',
      count: 30,
      active: true,
    });
    expect(describeNowcast(nowcast(0.4, 0.2, 0.3, 1))).toEqual({
      key: 'rain.allHour',
      active: true,
    });
  });
});

describe('scales', () => {
  const air = (usAqi: number, europeanAqi = 0, pm25 = 0, pm10 = 0) => ({
    usAqi,
    europeanAqi,
    pm25,
    pm10,
  });

  it('maps the US AQI band edges', () => {
    expect(aqiReading(air(50), 'us_epa')).toEqual({
      value: 50,
      band: 'aqi.band.good',
      elevated: false,
    });
    expect(aqiReading(air(100), 'us_epa')).toMatchObject({
      band: 'aqi.band.moderate',
      elevated: false,
    });
    expect(aqiReading(air(101), 'us_epa')).toMatchObject({
      band: 'aqi.band.sensitive',
      elevated: true,
    });
    expect(aqiReading(air(200), 'us_epa').band).toBe('aqi.band.unhealthy');
    expect(aqiReading(air(300), 'us_epa').band).toBe('aqi.band.veryUnhealthy');
    expect(aqiReading(air(301), 'us_epa').band).toBe('aqi.band.hazardous');
  });

  it('maps the EU AQI band edges', () => {
    expect(aqiReading(air(0, 20), 'eu_eaqi')).toMatchObject({
      value: 20,
      band: 'aqi.band.good',
      elevated: false,
    });
    expect(aqiReading(air(0, 60), 'eu_eaqi')).toMatchObject({
      band: 'aqi.band.moderate',
      elevated: false,
    });
    expect(aqiReading(air(0, 61), 'eu_eaqi')).toMatchObject({
      band: 'aqi.band.poor',
      elevated: true,
    });
    expect(aqiReading(air(0, 101), 'eu_eaqi').band).toBe('aqi.band.extremelyPoor');
  });

  it('computes the India sub-index as the CPCB worked examples do', () => {
    expect(indiaAqi(air(0, 0, 45, 0))).toBe(75);
    expect(indiaAqi(air(0, 0, 150, 0))).toBe(323);
  });

  it('uses the higher India sub-index and stops at 500', () => {
    // PM2.5 of 30 gives 50. PM10 of 250 gives 200.
    expect(aqiReading(air(0, 0, 30, 250), 'in_naqi')).toEqual({
      value: 200,
      band: 'aqi.band.moderate',
      elevated: false,
    });
    expect(aqiReading(air(0, 0, 100, 0), 'in_naqi')).toEqual({
      value: 233,
      band: 'aqi.band.poor',
      elevated: true,
    });
    expect(aqiReading(air(0, 0, 900, 0), 'in_naqi')).toMatchObject({
      value: 500,
      band: 'aqi.band.severe',
    });
  });

  it('maps the UV band edges', () => {
    expect(uvReading(2.4)).toEqual({ band: 'uv.low', elevated: false });
    expect(uvReading(5)).toEqual({ band: 'uv.moderate', elevated: false });
    expect(uvReading(6)).toEqual({ band: 'uv.high', elevated: true });
    expect(uvReading(10).band).toBe('uv.veryHigh');
    expect(uvReading(11).band).toBe('uv.extreme');
  });

  it('maps degrees to 8 compass points', () => {
    expect([0, 44, 225, 338, 360].map(cardinalDirection)).toEqual([
      'wind.direction.N',
      'wind.direction.NE',
      'wind.direction.SW',
      'wind.direction.N',
      'wind.direction.N',
    ]);
  });
});

describe('msToGoldenHour', () => {
  const events = sunEvents(daily);

  it('counts down inside the 3-hour notice window', () => {
    expect(msToGoldenHour(NOON + 3 * HOUR, events)).toBe(2 * HOUR);
    expect(msToGoldenHour(NOON + 5.5 * HOUR, events)).toBe(0);
  });

  it('returns null at midday and at night', () => {
    expect(msToGoldenHour(NOON, events)).toBeNull();
    expect(msToGoldenHour(NOON + 8 * HOUR, events)).toBeNull();
  });
});

describe('rankBentoCards', () => {
  const dry = { ...snapshotWith(), nowcast: nowcast(0, 0, 0, 0) };

  it('uses the calm order and omits air quality when there is no data', () => {
    expect(rankBentoCards({ ...dry, daily }, 'general', 'us_epa')).toEqual([
      'sevenDay',
      'sun',
      'wind',
      'uv',
      'rain',
    ]);
  });

  it('moves approaching rain to the top', () => {
    const snapshot = { ...dry, daily, nowcast: nowcast(0, 0, 0.5, 1) };
    expect(rankBentoCards(snapshot, 'general', 'us_epa')[0]).toBe('rain');
  });

  it('ranks alerts: air quality, UV, golden hour, wind', () => {
    const snapshot = {
      ...snapshotWith({ time: NOON + 4 * HOUR, uvIndex: 8, windKph: 35 }),
      nowcast: dry.nowcast,
      daily,
      airQuality: { usAqi: 160, europeanAqi: 85, pm25: 70, pm10: 90 },
    };
    expect(rankBentoCards(snapshot, 'general', 'us_epa')).toEqual([
      'airQuality',
      'uv',
      'sun',
      'wind',
      'sevenDay',
      'rain',
    ]);
  });

  it('lets a lens raise the cards for its activity', () => {
    const calm = { ...dry, daily };
    expect(rankBentoCards(calm, 'photographer', 'us_epa')[0]).toBe('sun');
    expect(rankBentoCards(calm, 'commuter', 'us_epa').slice(0, 2)).toEqual(['rain', 'wind']);
    expect(rankBentoCards(calm, 'runner', 'us_epa')[0]).toBe('uv');
  });

  it('uses the selected AQI scale to decide if air quality is an alert', () => {
    // PM2.5 of 70 is "unhealthy" on the US scale and "moderate" on the India scale.
    const snapshot = {
      ...dry,
      daily,
      airQuality: { usAqi: 160, europeanAqi: 85, pm25: 70, pm10: 90 },
    };
    expect(rankBentoCards(snapshot, 'general', 'us_epa')[0]).toBe('airQuality');
    expect(rankBentoCards(snapshot, 'general', 'in_naqi')[0]).toBe('sevenDay');
  });

  it('puts UV last at night', () => {
    const snapshot = { ...dry, ...snapshotWith({ isDay: false, uvIndex: 0 }), daily };
    expect(rankBentoCards(snapshot, 'general', 'us_epa').at(-1)).toBe('uv');
  });

  it('omits the rain card when the nowcast is over', () => {
    expect(rankBentoCards({ ...snapshotWith(), daily }, 'commuter', 'us_epa')).not.toContain(
      'rain',
    );
  });
});
