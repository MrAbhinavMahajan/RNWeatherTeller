import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { router, Stack } from 'expo-router';
import { lockAsync, OrientationLock } from 'expo-screen-orientation';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { usePermissionSync } from '@core/permissions/hooks';
import { usePermissionStore } from '@core/permissions/store';
import { startI18n, useLanguageSync } from '@core/settings/language';
import { persistOptions, queryClient } from '@core/storage/queryClient';
import { logger } from '@core/telemetry/logger';
import { sheet } from '@core/theme/tokens';

export { ErrorBoundary } from 'expo-router';

startI18n();

/** The sheet has its colour before its lazy content loads. */
const SHEET = { backgroundColor: sheet.surface };

export default function RootLayout() {
  useLanguageSync();
  usePermissionSync();

  const prompt = usePermissionStore((store) => store.prompt);
  useEffect(() => {
    if (prompt) router.push('/permission');
  }, [prompt]);

  // A tablet can ignore the orientation in `app.json`.
  useEffect(() => {
    lockAsync(OrientationLock.PORTRAIT_UP).catch((error: unknown) =>
      logger.warn('Portrait lock failed', error),
    );
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen
            name="cities"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              contentStyle: SHEET,
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              contentStyle: SHEET,
            }}
          />
          <Stack.Screen
            name="permission"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: 'fitToContents',
              sheetGrabberVisible: true,
            }}
          />
        </Stack>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
