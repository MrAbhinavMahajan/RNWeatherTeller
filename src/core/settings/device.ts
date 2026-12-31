import { getCalendars, getLocales } from 'expo-localization';

import type { DeviceLocale } from '@core/domain/settings';

export function deviceLocale(): DeviceLocale {
  const locales = getLocales();
  const [calendar] = getCalendars();
  return {
    languageCodes: locales.flatMap((locale) => locale.languageCode ?? []),
    regionCode: locales[0]?.regionCode ?? null,
    temperatureUnit: locales[0]?.temperatureUnit ?? null,
    uses24hourClock: calendar?.uses24hourClock ?? null,
  };
}
