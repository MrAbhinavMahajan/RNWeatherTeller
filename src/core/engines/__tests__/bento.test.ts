import { dayAt, HOUR, NOON, snapshotWith } from '../__fixtures__/weather';
import { rankBentoCards } from '../bentoRanking';
import { describeNowcast } from '../rainNowcast';
import { aqiReading, cardinalDirection, indiaAqi, uvCategory } from '../scales';
import { msToGoldenHour, sunEvents } from '../sun';
import { formatDuration, formatLocalWeekday } from '../timezone';
import { displaySpeed, displayTemperature } from '../units';

const nowcast = (...mm: number[]) => mm.map((precipMm, i) => ({ time: NOON + i * 15 * 60_000, precipMm }));
const daily = [dayAt(-1), dayAt(0), dayAt(1)];

describe('describeNowcast', () => {
  it.each([
    [[0, 0, 0, 0], 'No rain in the next hour.', false],
    [[0, 0.05, 0.6, 1], 'Rain starts in 30 min.', true],
    [[0.4, 0.2, 0, 0], 'Rain stops in 30 min.', true],
    [[0.4, 0.2, 0.3, 1], 'Rain for the next hour.', true],
  ] as const)('describes %j', (mm, text, active) => {
    expect(describeNowcast(nowcast(...mm))).toEqual({ text, active });
  });
});

describe('scales', () => {
  const air = (usAqi: number, europeanAqi = 0, pm25 = 0, pm10 = 0) => ({ usAqi, europeanAqi, pm25, pm10 });

  it('maps the US AQI band edges', () => {
    expect(aqiReading(air(50), 'us')).toEqual({ value: 50, label: 'Good', elevated: false, scaleName: 'US AQI' });
    expect(aqiReading(air(100), 'us')).toMatchObject({ label: 'Moderate', elevated: false });
    expect(aqiReading(air(101), 'us')).toMatchObject({ label: 'Unhealthy for sensitive groups', elevated: true });
    expect(aqiReading(air(200), 'us').label).toBe('Unhealthy');
    expect(aqiReading(air(300), 'us').label).toBe('Very unhealthy');
    expect(aqiReading(air(301), 'us').label).toBe('Hazardous');
  });

  it('maps the EU AQI band edges', () => {
    expect(aqiReading(air(0, 20), 'eu')).toMatchObject({ value: 20, label: 'Good', elevated: false });
    expect(aqiReading(air(0, 60), 'eu')).toMatchObject({ label: 'Moderate', elevated: false });
    expect(aqiReading(air(0, 61), 'eu')).toMatchObject({ label: 'Poor', elevated: true });
    expect(aqiReading(air(0, 101), 'eu').label).toBe('Extremely poor');
  });

  it('computes the India sub-index as the CPCB worked examples do', () => {
    expect(indiaAqi(air(0, 0, 45, 0))).toBe(75);
    expect(indiaAqi(air(0, 0, 150, 0))).toBe(323);
  });

  it('uses the higher India sub-index and stops at 500', () => {
    // PM2.5 of 30 gives 50. PM10 of 250 gives 200.
    expect(aqiReading(air(0, 0, 30, 250), 'india')).toEqual({
      value: 200,
      label: 'Moderate',
      elevated: false,
      scaleName: 'India AQI',
    });
    expect(aqiReading(air(0, 0, 100, 0), 'india')).toMatchObject({ value: 233, label: 'Poor', elevated: true });
    expect(aqiReading(air(0, 0, 900, 0), 'india')).toMatchObject({ value: 500, label: 'Severe' });
  });

  it('maps the UV band edges', () => {
    expect(uvCategory(2.4)).toEqual({ label: 'Low', elevated: false });
    expect(uvCategory(5)).toEqual({ label: 'Moderate', elevated: false });
    expect(uvCategory(6)).toEqual({ label: 'High', elevated: true });
    expect(uvCategory(10).label).toBe('Very high');
    expect(uvCategory(11).label).toBe('Extreme');
  });

  it('maps degrees to 8 compass points', () => {
    expect([0, 44, 90, 225, 338, 360].map(cardinalDirection)).toEqual(['N', 'NE', 'E', 'SW', 'N', 'N']);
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
  it('uses the calm order and omits air quality when there is no data', () => {
    expect(rankBentoCards({ ...snapshotWith(), daily }, 'general', 'us')).toEqual(['sevenDay', 'sun', 'wind', 'uv', 'rain']);
  });

  it('moves approaching rain to the top', () => {
    const snapshot = { ...snapshotWith(), daily, nowcast: nowcast(0, 0, 0.5, 1) };
    expect(rankBentoCards(snapshot, 'general', 'us')[0]).toBe('rain');
  });

  it('ranks alerts: air quality, UV, golden hour, wind', () => {
    const snapshot = {
      ...snapshotWith({ time: NOON + 4 * HOUR, uvIndex: 8, windKph: 35 }),
      daily,
      airQuality: { usAqi: 160, europeanAqi: 85, pm25: 70, pm10: 90 },
    };
    expect(rankBentoCards(snapshot, 'general', 'us')).toEqual(['airQuality', 'uv', 'sun', 'wind', 'sevenDay', 'rain']);
  });

  it('lets a lens raise the cards for its activity', () => {
    const calm = { ...snapshotWith(), daily };
    expect(rankBentoCards(calm, 'photographer', 'us')[0]).toBe('sun');
    expect(rankBentoCards(calm, 'commuter', 'us').slice(0, 2)).toEqual(['rain', 'wind']);
    expect(rankBentoCards(calm, 'runner', 'us')[0]).toBe('uv');
  });

  it('uses the selected AQI scale to decide if air quality is an alert', () => {
    // PM2.5 of 70 is "unhealthy" on the US scale and "moderate" on the India scale.
    const snapshot = { ...snapshotWith(), daily, airQuality: { usAqi: 160, europeanAqi: 85, pm25: 70, pm10: 90 } };
    expect(rankBentoCards(snapshot, 'general', 'us')[0]).toBe('airQuality');
    expect(rankBentoCards(snapshot, 'general', 'india')[0]).toBe('sevenDay');
  });

  it('puts UV last at night', () => {
    const snapshot = { ...snapshotWith({ isDay: false, uvIndex: 0 }), daily };
    expect(rankBentoCards(snapshot, 'general', 'us').at(-1)).toBe('uv');
  });
});

describe('labels', () => {
  it('formats the city-local weekday', () => {
    // 2026-06-15 is a Monday. 12:00 UTC is Tuesday 01:00 at UTC+13.
    expect(formatLocalWeekday(NOON, 0)).toBe('Mon');
    expect(formatLocalWeekday(NOON, 13 * 3600)).toBe('Tue');
  });

  it('converts temperature and speed to the display unit', () => {
    expect([displayTemperature(20.4, 'C'), displayTemperature(20, 'F'), displayTemperature(-40, 'F')]).toEqual([20, 68, -40]);
    expect(displaySpeed(100, 'mph')).toEqual({ value: 62, label: 'mph' });
    expect(displaySpeed(12.3, 'kmh')).toEqual({ value: 12, label: 'km/h' });
  });

  it('formats a duration', () => {
    expect(formatDuration(45 * 60_000)).toBe('45 min');
    expect(formatDuration(125 * 60_000)).toBe('2 h 05 min');
  });
});
