import { useEffect } from 'react';
import { Alert } from 'react-native';

import type { Settings, UiLanguage } from '@core/domain/settings';
import { i18n, initI18n, setUiLanguage } from '@core/i18n';
import { resolveUiLanguage } from '@core/i18n/resolver';
import { needsReload, reloadInDirectionOf } from '@core/i18n/rtl';

import { deviceLocale } from './device';
import { useSettingsStore } from './store';
import { useResolvedSettings } from './useFormattedWeather';

/** Starts i18n in the saved language. MMKV is synchronous, so the first text is already correct. */
export function startI18n(): void {
  initI18n(resolveUiLanguage(useSettingsStore.getState().language, deviceLocale().languageCodes));
}

/** `onConfirm` runs before the reload. A cancel changes nothing. */
function confirmReload(language: UiLanguage, onConfirm?: () => void): void {
  Alert.alert(i18n.t('settings.reloadTitle'), i18n.t('settings.reloadNow'), [
    { text: i18n.t('common.cancel'), style: 'cancel' },
    {
      text: i18n.t('settings.reload'),
      onPress: () => {
        onConfirm?.();
        void reloadInDirectionOf(language);
      },
    },
  ]);
}

/** Saves an explicit choice. A change between LTR and RTL asks first, because it reloads the app. */
export function selectLanguage(choice: Settings['language']): void {
  const save = () => useSettingsStore.getState().update({ language: choice });
  const next = resolveUiLanguage(choice, deviceLocale().languageCodes);
  if (needsReload(next)) {
    confirmReload(next, save);
  } else {
    save();
  }
}

/** Keeps i18next equal to the setting. Use it one time, in the root layout. */
export function useLanguageSync(): void {
  const { uiLanguage } = useResolvedSettings();

  useEffect(() => setUiLanguage(uiLanguage), [uiLanguage]);

  // The OS language can change between Arabic and another language while the app is closed.
  useEffect(() => {
    const launchLanguage = i18n.language as UiLanguage;
    if (needsReload(launchLanguage)) confirmReload(launchLanguage);
  }, []);
}
