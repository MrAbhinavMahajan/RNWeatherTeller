import type { AqiStandard, DeviceLocale, Language, ResolvedSettings, Settings } from '@/core/domain/settings';

const LANGUAGES: readonly Language[] = ['en', 'hi', 'ar'];
const RTL_LANGUAGES: readonly Language[] = ['ar'];

/** EU member states plus Iceland, Liechtenstein, Norway and Switzerland. */
const EUROPEAN_INDEX_REGIONS = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH'.split(' '),
);

function aqiStandardFor(regionCode: string | null): AqiStandard {
  if (regionCode === 'IN') return 'in_naqi';
  if (regionCode !== null && EUROPEAN_INDEX_REGIONS.has(regionCode)) return 'eu_eaqi';
  return 'us_epa';
}

export function isRtl(language: Language): boolean {
  return RTL_LANGUAGES.includes(language);
}

export function resolveSettings(settings: Settings, device: DeviceLocale): ResolvedSettings {
  const { units } = settings;
  const deviceLanguage = LANGUAGES.find((language) => language === device.languageCode) ?? 'en';

  return {
    language: settings.language === 'system' ? deviceLanguage : settings.language,
    temp: units.temp === 'auto' ? (device.temperatureUnit === 'fahrenheit' ? 'f' : 'c') : units.temp,
    wind: units.wind,
    hour12: units.timeFormat === 'system' ? device.uses24hourClock === false : units.timeFormat === '12h',
    aqiStandard: settings.aqiStandard === 'auto' ? aqiStandardFor(device.regionCode) : settings.aqiStandard,
  };
}
