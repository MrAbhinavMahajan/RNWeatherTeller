import {
  convertPrecip,
  convertPressure,
  convertTemperature,
  convertTemperatureDelta,
  convertWind,
} from '../units';

describe('unit conversion', () => {
  it('converts °C to °F and keeps °C', () => {
    expect(convertTemperature(0, 'f')).toBe(32);
    expect(convertTemperature(100, 'f')).toBe(212);
    expect(convertTemperature(-40, 'f')).toBe(-40);
    expect(convertTemperature(21.5, 'c')).toBe(21.5);
  });

  it('converts a temperature difference with no offset', () => {
    expect(convertTemperatureDelta(5, 'f')).toBe(9);
    expect(convertTemperatureDelta(-5, 'c')).toBe(-5);
  });

  it('converts km/h to mph, m/s and knots', () => {
    expect(convertWind(100, 'kmh')).toBe(100);
    expect(convertWind(160.9344, 'mph')).toBeCloseTo(100, 6);
    expect(convertWind(36, 'ms')).toBeCloseTo(10, 6);
    expect(convertWind(18.52, 'kn')).toBeCloseTo(10, 6);
  });

  it('converts mm to inches', () => {
    expect(convertPrecip(25.4, 'in')).toBeCloseTo(1, 6);
    expect(convertPrecip(3, 'mm')).toBe(3);
  });

  it('converts hPa to inHg and mmHg', () => {
    // Standard atmosphere: 1013.25 hPa = 29.9213 inHg = 760 mmHg.
    expect(convertPressure(1013.25, 'inhg')).toBeCloseTo(29.9213, 3);
    expect(convertPressure(1013.25, 'mmhg')).toBeCloseTo(760, 2);
    expect(convertPressure(1013.25, 'hpa')).toBe(1013.25);
  });
});
