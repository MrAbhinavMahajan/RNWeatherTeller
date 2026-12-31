import { initI18n } from '../index';

const { t } = initI18n('en');

/** `tsc --noEmit` checks this file. An `@ts-expect-error` with no error below it fails the build. */
export function compileTimeChecks() {
  t('rain.startsIn', { count: 1 });
  t('hero.updated', { time: '4 PM' });
  // @ts-expect-error A misspelled key.
  t('rain.startIn', { count: 1 });
  // @ts-expect-error A missing parameter.
  t('hero.updated');
  // @ts-expect-error One of two parameters.
  t('hero.highLow', { high: 20 });
}

it('returns text for a typed key', () => {
  expect(t('hero.updated', { time: '4 PM' })).toBe('Updated 4 PM');
});
