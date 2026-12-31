import {
  AndroidImportance,
  getExactAlarmPermissionsAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestExactAlarmPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { i18n } from '@core/i18n';

import { stateFrom } from '../rules';
import type { PermissionAdapter } from '../types';

export const ALERT_CHANNEL_ID = 'weather-alerts';

/** Android shows no notification without a channel. A second call only updates the name. */
export async function ensureAlertChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(ALERT_CHANNEL_ID, {
    name: i18n.t('permission.notifications.title'),
    importance: AndroidImportance.DEFAULT,
  });
}

function toState(response: NotificationPermissionsStatus) {
  const status = response.ios?.status;
  return stateFrom(
    response,
    status === IosAuthorizationStatus.PROVISIONAL || status === IosAuthorizationStatus.EPHEMERAL,
  );
}

export const notifications: PermissionAdapter = {
  check: async () => toState(await getPermissionsAsync()),
  request: async () => {
    // Android 13 and later show the system dialog only after a channel exists.
    await ensureAlertChannel();
    return toState(await requestPermissionsAsync());
  },
};

/** Android 14 and later deny this by default. The request opens a system settings page. */
export const exactAlarm: PermissionAdapter = {
  prerequisite: 'notifications',
  check: async () => stateFrom(await getExactAlarmPermissionsAsync()),
  request: async () => stateFrom(await requestExactAlarmPermissionsAsync()),
};
