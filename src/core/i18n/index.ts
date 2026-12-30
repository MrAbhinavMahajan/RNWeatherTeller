// i18next needs `Intl.PluralRules`. This adds it only where the JS engine does not have it.
import 'intl-pluralrules';

import i18n, { use as registerPlugin } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { Language } from '@/core/domain/settings';

import ar from './locales/ar.json';
import en from './locales/en.json';
import hi from './locales/hi.json';

/** English is the reference. `satisfies` fails the build when a language lacks a key. */
export const resources = {
  en: { translation: en },
  hi: { translation: hi },
  ar: { translation: ar },
} satisfies Record<Language, { translation: typeof en }>;

/** Synchronous: the dictionaries are in the bundle, so the first render has text. */
export function initI18n(language: Language): typeof i18n {
  if (!i18n.isInitialized) {
    void registerPlugin(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: 'en',
      initAsync: false,
      interpolation: { escapeValue: false },
    });
  }
  return i18n;
}

export { i18n };
