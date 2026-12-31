import { reloadAppAsync } from 'expo';
import { I18nManager } from 'react-native';

import type { UiLanguage } from '@core/domain/settings';

function isRtl(language: UiLanguage): boolean {
  return language === 'ar';
}

/** `I18nManager.isRTL` is fixed at launch, so a change of direction needs a reload. */
export function needsReload(language: UiLanguage): boolean {
  return isRtl(language) !== I18nManager.isRTL;
}

export async function reloadInDirectionOf(language: UiLanguage): Promise<void> {
  I18nManager.allowRTL(isRtl(language));
  I18nManager.forceRTL(isRtl(language));
  await reloadAppAsync('Layout direction change');
}
