import { useTranslation } from 'react-i18next';

import { typeScale } from '@core/theme/tokens';

/** Indic vowel signs and Arabic marks go above and below the Latin line box. */
const LINE_HEIGHT_RATIO: Record<string, number> = { hi: 1.6, kn: 1.6, ta: 1.6, ml: 1.6, ar: 1.6 };
const LATIN_RATIO = 1.3;

export function getScriptLineHeight(language: string, fontSize: number): number {
  return Math.ceil(fontSize * (LINE_HEIGHT_RATIO[language] ?? LATIN_RATIO));
}

/** The type scale for the script of a language. `hero` shows Latin digits only, so it does not change. */
export function typeFor(language: string) {
  const taller = <T extends { fontSize: number; lineHeight: number }>(style: T) => ({
    ...style,
    lineHeight: Math.max(style.lineHeight, getScriptLineHeight(language, style.fontSize)),
  });
  return {
    hero: typeScale.hero,
    title: taller(typeScale.title),
    body: taller(typeScale.body),
    label: taller(typeScale.label),
    caption: taller(typeScale.caption),
    // Letter spacing breaks Arabic joins and Indic conjuncts.
    overline: {
      ...taller(typeScale.overline),
      letterSpacing: language in LINE_HEIGHT_RATIO ? 0 : 1,
    },
  };
}

export function useType() {
  return typeFor(useTranslation().i18n.language);
}
