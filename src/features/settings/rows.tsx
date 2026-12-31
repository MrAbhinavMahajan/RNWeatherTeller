import { useQueryClient } from '@tanstack/react-query';
import { getCalendars } from 'expo-localization';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking } from 'react-native';

import { formatDate } from '@core/i18n/formatters';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';

import { Row } from './controls';
import { LanguagePicker, useLanguageLabel } from './LanguagePicker';

const CLEARED_NOTICE_MS = 2000;

export function ClearCacheRow() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    if (!cleared) return;
    const timer = setTimeout(() => setCleared(false), CLEARED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [cleared]);

  return (
    <Row
      label={cleared ? t('settings.cacheCleared') : t('settings.clearCache')}
      value={cleared ? '✓' : ''}
      onPress={() => {
        // Drops the cached forecasts. The screens that are open fetch again.
        void queryClient.resetQueries({ queryKey: ['weather'] });
        selectionHaptic();
        setCleared(true);
      }}
    />
  );
}

export function LocationPermissionRow() {
  const { t } = useTranslation();
  const [permission, , readPermission] = Location.useForegroundPermissions({ get: true });

  // The user can change the permission in the system settings, then come back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermission();
    });
    return () => subscription.remove();
  }, [readPermission]);

  return (
    <Row
      label={t('settings.locationPermission')}
      value={permission ? t(`settings.permission.${permission.status}`) : ''}
      chevron
      onPress={() => void Linking.openSettings()}
    />
  );
}

export function LanguageRow({ gpsRegion }: { gpsRegion: string | null }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row
        label={t('settings.language')}
        value={useLanguageLabel()}
        chevron
        onPress={() => setOpen(true)}
      />
      <LanguagePicker visible={open} gpsRegion={gpsRegion} onClose={() => setOpen(false)} />
    </>
  );
}

/** Shows that formats follow the device region, not the language. */
export function RegionFormatRow() {
  const { t } = useTranslation();
  const { clock, regionCode } = useFormattedWeather();
  const [today] = useState(() => Date.now());
  const [calendar] = getCalendars();
  const date = formatDate(today, clock(calendar?.timeZone ?? 'UTC'));
  return (
    <Row label={t('settings.regionFormat')} value={regionCode ? `${date} (${regionCode})` : date} />
  );
}
