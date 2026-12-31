import { initI18n, setUiLanguage } from '../index';
import { pseudoText } from '../pseudo';
import { getScriptLineHeight, typeFor } from '../typography';

describe('pseudo-localization', () => {
  it('accents the text, adds 35% and adds brackets', () => {
    expect(pseudoText('Weather')).toBe('[!! Ŵëäţĥëŕ~~~ !!]');
  });

  it('keeps placeholders and plural keys, so interpolation still works', () => {
    const i18n = initI18n('en');
    setUiLanguage('pseudo');
    expect(i18n.t('hero.updated', { time: '16:00' })).toBe('[!! Üþđäţëđ 16:00~~~ !!]');
    expect(i18n.t('rain.startsIn', { count: 30 })).toContain('30');
    setUiLanguage('en');
  });
});

describe('script line height', () => {
  it('is taller for Indic and Arabic scripts', () => {
    expect(getScriptLineHeight('en', 20)).toBe(26);
    expect(
      ['hi', 'kn', 'ta', 'ml', 'ar'].map((language) => getScriptLineHeight(language, 20)),
    ).toEqual(Array(5).fill(32));
  });

  it('keeps the Latin scale and the hero digits', () => {
    expect(typeFor('de').body.lineHeight).toBe(28);
    expect(typeFor('kn').body.lineHeight).toBe(32);
    expect(typeFor('kn').hero).toEqual(typeFor('en').hero);
  });

  it('removes letter spacing where it breaks the script', () => {
    expect(
      ['en', 'de', 'ar', 'kn'].map((language) => typeFor(language).overline.letterSpacing),
    ).toEqual([1, 1, 0, 0]);
  });
});
