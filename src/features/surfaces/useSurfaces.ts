import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { weatherQuery } from '@core/api/weatherQuery';
import type { GeoLocation } from '@core/domain/weather';
import { useSettingsStore } from '@core/settings/store';
import { useResolvedSettings } from '@core/settings/useFormattedWeather';

import { registerBackgroundRefresh } from './backgroundRefresh';
import { updateSurfaces } from './updateSurfaces';

/** Updates the surfaces when the forecast, the city, the language, a unit or an alert setting changes. */
export function useSurfaces(city: GeoLocation): void {
  const { data } = useQuery(weatherQuery(city));
  const { language } = useTranslation().i18n;
  const format = useResolvedSettings();
  const notifications = useSettingsStore((state) => state.notifications);

  useEffect(registerBackgroundRefresh, []);

  useEffect(() => {
    if (data) void updateSurfaces(city, data);
  }, [data, city, language, format, notifications]);
}
