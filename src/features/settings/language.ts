import { useEffect } from 'react';
import { Alert, DevSettings, I18nManager } from 'react-native';

import type { Language } from '@/core/domain/settings';
import { isRtl } from '@/core/engines/resolveSettings';
import { i18n } from '@/core/i18n';

import { useResolvedSettings } from './useFormattedWeather';

/** Changes the text at once. Returns true when the layout direction needs an app reload. */
function applyLanguage(language: Language): boolean {
  void i18n.changeLanguage(language);
  const rtl = isRtl(language);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return rtl !== I18nManager.isRTL;
}

/** Keeps i18next and the layout direction equal to the language setting. */
export function useLanguageSync(): void {
  const { language } = useResolvedSettings();

  // Uses `i18n.t`, not `useTranslation`: that `t` changes with each language change and would run this effect again.
  useEffect(() => {
    if (!applyLanguage(language)) return;
    // A release build has no reload API without `expo-updates`, so the user reopens the app.
    if (__DEV__) {
      Alert.alert(i18n.t('settings.reloadTitle'), i18n.t('settings.reloadNow'), [
        { text: i18n.t('settings.reload'), onPress: () => DevSettings.reload() },
      ]);
    } else {
      Alert.alert(i18n.t('settings.reloadTitle'), i18n.t('settings.reloadManual'), [{ text: i18n.t('common.done') }]);
    }
  }, [language]);
}
