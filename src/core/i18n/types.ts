import 'i18next';

import type en from './locales/en';

/**
 * Makes `t('…')` accept only keys that exist in `en.ts`. The literal types of `en.ts` also let
 * i18next require each `{{param}}`. A wrong key or a missing parameter is a compile error.
 */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
