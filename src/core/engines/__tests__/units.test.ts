import { DEFAULT_SETTINGS, type DeviceLocale, type Settings } from '@/core/domain/settings';

import { isRtl, resolveSettings } from '../resolveSettings';
import { convertPrecip, convertPressure, convertTemperature, convertTemperatureDelta, convertWind } from '../units';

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

describe('resolveSettings', () => {
  const india: DeviceLocale = { languageCode: 'hi', regionCode: 'IN', temperatureUnit: 'celsius', uses24hourClock: false };
  const usa: DeviceLocale = { languageCode: 'en', regionCode: 'US', temperatureUnit: 'fahrenheit', uses24hourClock: false };
  const germany: DeviceLocale = { languageCode: 'de', regionCode: 'DE', temperatureUnit: 'celsius', uses24hourClock: true };

  it('takes each automatic value from the device', () => {
    expect(resolveSettings(DEFAULT_SETTINGS, india)).toEqual({
      language: 'hi',
      temp: 'c',
      wind: 'kmh',
      hour12: true,
      aqiStandard: 'in_naqi',
    });
    expect(resolveSettings(DEFAULT_SETTINGS, usa)).toMatchObject({ language: 'en', temp: 'f', aqiStandard: 'us_epa' });
  });

  it('uses English for a device language that has no dictionary', () => {
    expect(resolveSettings(DEFAULT_SETTINGS, germany)).toMatchObject({
      language: 'en',
      hour12: false,
      aqiStandard: 'eu_eaqi',
    });
  });

  it('lets an explicit setting override the device', () => {
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      language: 'ar',
      aqiStandard: 'us_epa',
      units: { ...DEFAULT_SETTINGS.units, temp: 'f', wind: 'kn', timeFormat: '24h' },
    };
    expect(resolveSettings(settings, india)).toEqual({
      language: 'ar',
      temp: 'f',
      wind: 'kn',
      hour12: false,
      aqiStandard: 'us_epa',
    });
  });

  it('falls back to °C and the 24-hour clock when the device reports nothing', () => {
    const unknown: DeviceLocale = { languageCode: null, regionCode: null, temperatureUnit: null, uses24hourClock: null };
    expect(resolveSettings(DEFAULT_SETTINGS, unknown)).toMatchObject({ temp: 'c', hour12: false, language: 'en' });
  });

  it('marks only Arabic as right-to-left', () => {
    expect([isRtl('en'), isRtl('hi'), isRtl('ar')]).toEqual([false, false, true]);
  });
});
