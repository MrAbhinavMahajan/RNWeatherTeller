import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { usePermissionStore } from '@core/permissions/store';
import { SoftPermissionSheet } from '@shared/SoftPermissionSheet';

/** A route, not a modal in the root layout: it must open above the city and settings sheets. */
export default function PermissionRoute() {
  const { t } = useTranslation();
  // Keeps the text while the sheet closes, after the store has dropped the prompt.
  const [prompt] = useState(() => usePermissionStore.getState().prompt);

  // A swipe down is a "Not now". After a button press this has no effect.
  useEffect(() => () => prompt?.answer(false), [prompt]);

  if (!prompt) return null;
  const blocked = prompt.kind === 'settings';
  const close = (accepted: boolean) => {
    router.back();
    prompt.answer(accepted);
  };

  return (
    <SoftPermissionSheet
      title={t(`permission.${prompt.id}.title`)}
      body={blocked ? t('permission.blocked') : t(`permission.${prompt.id}.body`)}
      confirmLabel={blocked ? t('permission.openSettings') : t('permission.continue')}
      declineLabel={t('permission.notNow')}
      onConfirm={() => close(true)}
      onDecline={() => close(false)}
    />
  );
}
