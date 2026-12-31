import { Linking } from 'react-native';

import { logger } from '@core/telemetry/logger';

import { locationBackground, locationForeground } from './adapters/location';
import { exactAlarm, notifications } from './adapters/notifications';
import { createPermissionManager } from './manager';

export function openSystemSettings(): void {
  Linking.openSettings().catch((error: unknown) =>
    logger.warn('System settings did not open', error),
  );
}

export const permissions = createPermissionManager(
  { locationForeground, locationBackground, notifications, exactAlarm },
  openSystemSettings,
);
