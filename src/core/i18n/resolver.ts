import {
  LANGUAGES,
  type DeviceLocale,
  type Language,
  type ResolvedSettings,
  type Settings,
  type UiLanguage,
} from '@core/domain/settings';

import { aqiStandardOf, languageOfRegion, unitSystemOf } from './regionMap';

function supported(code: string | null): Language | null {
  return LANGUAGES.find((language) => language === code) ?? null;
}

/** Priority: user choice > first OS language that has a dictionary > English. Location is never an input. */
export function resolveUiLanguage(
  choice: Settings['language'],
  osLanguages: readonly string[],
): UiLanguage {
  if (choice !== 'system') return choice;
  return osLanguages.map(supported).find((language) => language !== null) ?? 'en';
}

/** Units, dates and the AQI standard follow the device region. They do not follow the UI language. */
export function resolveSettings(settings: Settings, device: DeviceLocale): ResolvedSettings {
  const { units } = settings;
  const { regionCode } = device;
  const uiLanguage = resolveUiLanguage(settings.language, device.languageCodes);
  const language = uiLanguage === 'pseudo' ? 'en' : uiLanguage;
  const imperial = unitSystemOf(regionCode) === 'imperial';
  const deviceTemp = device.temperatureUnit ?? (imperial ? 'fahrenheit' : 'celsius');

  return {
    uiLanguage,
    language,
    regionCode,
    // Fixed calendar and digits: `ar-SA` would use the Islamic calendar, and Arabic-Indic digits would not match the hero.
    formatLocale: `${regionCode ? `${language}-${regionCode}` : language}-u-ca-gregory-nu-latn`,
    temp: units.temp === 'auto' ? (deviceTemp === 'fahrenheit' ? 'f' : 'c') : units.temp,
    // The United Kingdom is metric for temperature, but forecasts wind in mph.
    wind: units.wind === 'auto' ? (imperial || regionCode === 'GB' ? 'mph' : 'kmh') : units.wind,
    hour12:
      units.timeFormat === 'system' ? device.uses24hourClock === false : units.timeFormat === '12h',
    aqiStandard: settings.aqiStandard === 'auto' ? aqiStandardOf(regionCode) : settings.aqiStandard,
  };
}

/** The local language of a GPS region, if the app has a dictionary for it. */
export function localLanguage(gpsRegion: string | null): Language | null {
  return gpsRegion ? supported(languageOfRegion(gpsRegion)) : null;
}

/** The language to offer in the suggestion pill, or null for no pill. This never changes the language. */
export function suggestLanguage(
  gpsRegion: string | null,
  active: UiLanguage,
  dismissedRegions: readonly string[],
): Language | null {
  if (gpsRegion === null || dismissedRegions.includes(gpsRegion)) return null;
  const local = localLanguage(gpsRegion);
  return local === active ? null : local;
}
