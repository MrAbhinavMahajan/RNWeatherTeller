import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, DevSettings, I18nManager } from 'react-native';

import type { Language } from '@/core/domain/settings';
import { isRtl } from '@/core/engines/resolveSettings';
import { i18n } from '@/core/i18n';

import { useResolvedSettings } from './useFormattedWeather';

/** Changes the text at once. Returns true when the layout direction needs an app reload. */
function applyLanguage(language: Language): boolean {
  void i18n.changeLanguage(language);
  const rtl = isRtl(language);
  if (rtl === I18nManager.isRTL) return false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return true;
}

/** Keeps i18next and the layout direction equal to the language setting. */
export function useLanguageSync(): void {
  const { language } = useResolvedSettings();
  const { t } = useTranslation();

  useEffect(() => {
    if (!applyLanguage(language)) return;
    // A release build has no reload API without `expo-updates`, so the user reopens the app.
    if (__DEV__) {
      Alert.alert(t('settings.reloadTitle'), t('settings.reloadNow'), [
        { text: t('settings.reload'), onPress: () => DevSettings.reload() },
      ]);
    } else {
      Alert.alert(t('settings.reloadTitle'), t('settings.reloadManual'), [{ text: t('common.done') }]);
    }
  }, [language, t]);
}
