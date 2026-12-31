import { BackgroundTaskResult, registerTaskAsync } from 'expo-background-task';
import { defineTask } from 'expo-task-manager';

import { weatherQuery } from '@core/api/weatherQuery';
import type { GeoLocation } from '@core/domain/weather';
import { startI18n } from '@core/settings/language';
import { queryClient } from '@core/storage/queryClient';
import { logger } from '@core/telemetry/logger';

import { updateSurfaces } from './updateSurfaces';

const TASK = 'refresh-surfaces';
/** A minimum. The system selects the time, and can wait much longer to save the battery. */
const INTERVAL_MINUTES = 60;

/** Call this in the entry file: the system can start the app for this task with no screen. */
export function defineBackgroundRefresh(getCity: () => GeoLocation | undefined): void {
  defineTask(TASK, async () => {
    try {
      startI18n();
      const city = getCity();
      if (city) {
        await updateSurfaces(
          city,
          await queryClient.fetchQuery({ ...weatherQuery(city), staleTime: 0 }),
        );
      }
      return BackgroundTaskResult.Success;
    } catch (error) {
      logger.warn('Background refresh failed', error);
      return BackgroundTaskResult.Failed;
    }
  });
}

export function registerBackgroundRefresh(): void {
  registerTaskAsync(TASK, { minimumInterval: INTERVAL_MINUTES }).catch((error: unknown) =>
    // The iOS simulator has no background tasks.
    logger.warn('Background refresh is not available', error),
  );
}
