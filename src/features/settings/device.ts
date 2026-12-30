import { getCalendars, getLocales } from 'expo-localization';

import type { DeviceLocale } from '@/core/domain/settings';

export function deviceLocale(): DeviceLocale {
  const [locale] = getLocales();
  const [calendar] = getCalendars();
  return {
    languageCode: locale?.languageCode ?? null,
    regionCode: locale?.regionCode ?? null,
    temperatureUnit: locale?.temperatureUnit ?? null,
    uses24hourClock: calendar?.uses24hourClock ?? null,
  };
}
