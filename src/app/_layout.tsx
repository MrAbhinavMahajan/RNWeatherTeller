import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { defaultShouldDehydrateQuery, QueryClient, type Query } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initI18n } from '@core/i18n';
import { resolveUiLanguage } from '@core/i18n/resolver';
import { kvStorage } from '@core/storage/kv';
import { deviceLocale } from '@core/settings/device';
import { useLanguageSync } from '@core/settings/language';
import { useSettingsStore } from '@core/settings/store';

export { ErrorBoundary } from 'expo-router';

const ONE_DAY = 24 * 60 * 60_000;
/** Change this when the shape of a cached query changes. Old caches are then dropped. */
const CACHE_VERSION = '5';

// gcTime must cover maxAge, or restored queries are dropped before first use.
const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: ONE_DAY } } });
const persister = createSyncStoragePersister({ storage: kvStorage });
const persistOptions = {
  persister,
  maxAge: ONE_DAY,
  buster: CACHE_VERSION,
  // City searches stay in memory only.
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) =>
      query.queryKey[0] === 'weather' && defaultShouldDehydrateQuery(query),
  },
};

// The settings store reads MMKV synchronously, so the first render is in the correct language.
initI18n(resolveUiLanguage(useSettingsStore.getState().language, deviceLocale().languageCodes));

export default function RootLayout() {
  useLanguageSync();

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
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
            }}
          />
        </Stack>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
