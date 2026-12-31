import i18n from 'i18next';

import type { Language, UiLanguage } from '@core/domain/settings';

import en from './locales/en';
import { pseudoDictionary } from './pseudo';

type Strings<T> = { [K in keyof T]: T[K] extends string ? string : Strings<T[K]> };
/** English is the reference. A dictionary that lacks a key is a compile error in `LOADERS`. */
export type Dictionary = Strings<typeof en>;

/**
 * Each `require` runs on first use, so an unused language is never parsed. The files are in the
 * app bundle: they work offline, and they load with no async gap that would flash English.
 */
const LOADERS: Record<Exclude<UiLanguage, 'en'>, () => Dictionary> = {
  hi: () => require('./locales/hi.json') as typeof import('./locales/hi.json'),
  kn: () => require('./locales/kn.json') as typeof import('./locales/kn.json'),
  de: () => require('./locales/de.json') as typeof import('./locales/de.json'),
  ar: () => require('./locales/ar.json') as typeof import('./locales/ar.json'),
  pseudo: () => pseudoDictionary(en),
};

export function loadDictionary(language: UiLanguage): Dictionary {
  return language === 'en' ? en : LOADERS[language]();
}

/** Call this before text of `language` is shown. */
export function ensureLanguage(language: UiLanguage): void {
  if (!i18n.hasResourceBundle(language, 'translation')) {
    i18n.addResourceBundle(language, 'translation', loadDictionary(language));
  }
}

/** Each language in its own script, so that a user can find it from any language. */
export const AUTONYMS: Record<Language, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
  de: 'Deutsch',
  ar: 'العربية',
};
