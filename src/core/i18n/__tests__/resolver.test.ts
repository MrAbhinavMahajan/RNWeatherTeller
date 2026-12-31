import { DEFAULT_SETTINGS, type DeviceLocale, type Settings } from '@core/domain/settings';

import { aqiStandardOf, languageOfRegion, toRegionCode, unitSystemOf } from '../regionMap';
import { resolveSettings, resolveUiLanguage, suggestLanguage } from '../resolver';

const device = (languageCodes: string[], regionCode: string | null): DeviceLocale => ({
  languageCodes,
  regionCode,
  temperatureUnit: null,
  uses24hourClock: null,
});

describe('UI language: user choice > OS > English', () => {
  it('uses the explicit choice first', () => {
    expect(resolveUiLanguage('kn', ['de', 'en'])).toBe('kn');
  });

  it('uses the first OS language that has a dictionary', () => {
    expect(resolveUiLanguage('system', ['de', 'en'])).toBe('de');
    expect(resolveUiLanguage('system', ['ta', 'hi', 'en'])).toBe('hi');
  });

  it('falls back to English', () => {
    expect(resolveUiLanguage('system', ['ja', 'fr'])).toBe('en');
    expect(resolveUiLanguage('system', [])).toBe('en');
  });
});

describe('regional format is independent of the UI language', () => {
  it('gives an English user in India metric units and the India AQI', () => {
    expect(resolveSettings(DEFAULT_SETTINGS, device(['en'], 'IN'))).toEqual({
      uiLanguage: 'en',
      language: 'en',
      regionCode: 'IN',
      formatLocale: 'en-IN-u-ca-gregory-nu-latn',
      temp: 'c',
      wind: 'kmh',
      hour12: false,
      aqiStandard: 'in_naqi',
    });
  });

  it('keeps the region when only the language changes', () => {
    const kannada: Settings = { ...DEFAULT_SETTINGS, language: 'kn' };
    expect(resolveSettings(kannada, device(['en'], 'US'))).toMatchObject({
      formatLocale: 'kn-US-u-ca-gregory-nu-latn',
      temp: 'f',
      wind: 'mph',
      aqiStandard: 'us_epa',
    });
  });

  it('prefers what the OS reports, and an explicit unit over both', () => {
    const american: DeviceLocale = {
      ...device(['en'], 'US'),
      temperatureUnit: 'celsius',
      uses24hourClock: false,
    };
    expect(resolveSettings(DEFAULT_SETTINGS, american)).toMatchObject({ temp: 'c', hour12: true });
    const explicit: Settings = {
      ...DEFAULT_SETTINGS,
      aqiStandard: 'eu_eaqi',
      units: { ...DEFAULT_SETTINGS.units, temp: 'f', wind: 'kn', timeFormat: '24h' },
    };
    expect(resolveSettings(explicit, american)).toMatchObject({
      temp: 'f',
      wind: 'kn',
      hour12: false,
      aqiStandard: 'eu_eaqi',
    });
  });

  it('uses °C and mph in the United Kingdom', () => {
    expect(resolveSettings(DEFAULT_SETTINGS, device(['en'], 'GB'))).toMatchObject({
      temp: 'c',
      wind: 'mph',
    });
  });

  it('formats pseudo text as English', () => {
    const pseudo: Settings = { ...DEFAULT_SETTINGS, language: 'pseudo' };
    expect(resolveSettings(pseudo, device(['de'], null))).toMatchObject({
      uiLanguage: 'pseudo',
      language: 'en',
      formatLocale: 'en-u-ca-gregory-nu-latn',
    });
  });
});

describe('region map', () => {
  it.each([
    ['IN-KA', 'kn'],
    ['IN-MH', 'mr'],
    ['IN-TN', 'ta'],
    ['IN-KL', 'ml'],
    ['IN-AP', 'te'],
    ['IN-TG', 'te'],
    ['IN-WB', 'bn'],
    ['IN-GJ', 'gu'],
    ['IN-PB', 'pa'],
    ['IN-DL', 'hi'],
    ['IN-UP', 'hi'],
    ['CH-GE', 'fr'],
    ['CH-VD', 'fr'],
    ['CH-ZH', 'de'],
    ['CH-BE', 'de'],
    ['CH-TI', 'it'],
    ['BE-VLG', 'nl'],
    ['BE-WAL', 'fr'],
    ['ES-CT', 'ca'],
    ['ES-PV', 'eu'],
    ['ES-GA', 'gl'],
    ['ES-MD', 'es'],
    ['CA-QC', 'fr'],
    ['CA-ON', 'en'],
    ['US-CA', 'en'],
    ['DE-BY', 'de'],
    ['FR', 'fr'],
    ['JP', 'ja'],
    ['SA', 'ar'],
  ])('maps %s to %s', (region, language) => {
    expect(languageOfRegion(region)).toBe(language);
  });

  it('gives no language when a multilingual country has no known subdivision', () => {
    expect(['IN', 'IN-NL', 'CH', 'BE', 'BE-BRU', 'ZZ'].map(languageOfRegion)).toEqual(
      Array(6).fill(null),
    );
  });

  it('turns geocoder text into an ISO code: code, English name or local name', () => {
    expect(['KA', 'Karnataka', 'ಕರ್ನಾಟಕ', 'कर्नाटक'].map((text) => toRegionCode('IN', text))).toEqual(
      Array(4).fill('IN-KA'),
    );
    expect(toRegionCode('IN', 'TS')).toBe('IN-TG');
    expect(toRegionCode('CH', 'Geneve')).toBe('CH-GE');
    expect(toRegionCode('CH', 'Genève')).toBe('CH-GE');
    expect(toRegionCode('BE', 'Vlaanderen')).toBe('BE-VLG');
    expect(toRegionCode('US', 'CA')).toBe('US-CA');
  });

  it('keeps the country when the subdivision is not known', () => {
    expect(toRegionCode('IN', 'Nagaland')).toBe('IN');
    expect(toRegionCode('DE', null)).toBe('DE');
  });

  it('gives each country its units and AQI standard', () => {
    expect(['US', 'LR', 'IN', 'DE', 'GB', null].map(unitSystemOf)).toEqual([
      'imperial',
      'imperial',
      'metric',
      'metric',
      'metric',
      'metric',
    ]);
    expect(['US', 'IN', 'DE', 'CH', 'JP', null].map(aqiStandardOf)).toEqual([
      'us_epa',
      'in_naqi',
      'eu_eaqi',
      'eu_eaqi',
      'us_epa',
      'us_epa',
    ]);
  });
});

describe('suggestLanguage', () => {
  it('offers the local language when it differs from the active one', () => {
    expect(suggestLanguage('IN-KA', 'en', [])).toBe('kn');
    expect(suggestLanguage('CH-ZH', 'en', [])).toBe('de');
  });

  it('offers nothing when the local language is active, has no dictionary, or is not known', () => {
    expect(suggestLanguage('IN-KA', 'kn', [])).toBeNull();
    expect(suggestLanguage('IN-TN', 'en', [])).toBeNull();
    expect(suggestLanguage('IN', 'en', [])).toBeNull();
    expect(suggestLanguage(null, 'en', [])).toBeNull();
  });

  it('stays closed in a dismissed region only', () => {
    expect(suggestLanguage('IN-KA', 'en', ['IN-KA'])).toBeNull();
    expect(suggestLanguage('IN-DL', 'en', ['IN-KA'])).toBe('hi');
  });
});
