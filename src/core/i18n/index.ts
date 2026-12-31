// i18next needs `Intl.PluralRules`. This adds it only where the JS engine does not have it.
import 'intl-pluralrules';

import i18n, { changeLanguage, use as registerPlugin } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { UiLanguage } from '@core/domain/settings';

import { ensureLanguage } from './loader';
import en from './locales/en';

/** Synchronous, so the first render has text in the correct language. */
export function initI18n(language: UiLanguage): typeof i18n {
  if (!i18n.isInitialized) {
    void registerPlugin(initReactI18next).init({
      resources: { en: { translation: en } },
      lng: 'en',
      fallbackLng: 'en',
      initAsync: false,
      interpolation: { escapeValue: false },
    });
  }
  setUiLanguage(language);
  return i18n;
}

export function setUiLanguage(language: UiLanguage): void {
  ensureLanguage(language);
  void changeLanguage(language);
}

export { i18n };
