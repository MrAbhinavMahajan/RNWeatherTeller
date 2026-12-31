import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import {
  defaultShouldDehydrateQuery,
  QueryCache,
  QueryClient,
  type Query,
} from '@tanstack/react-query';

import { logger } from '@core/telemetry/logger';

import { kvStorage } from './mmkv';

const ONE_DAY = 24 * 60 * 60_000;
/** Change this when the shape of a cached query changes. Old caches are then dropped. */
const CACHE_VERSION = '5';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => logger.warn(`Query failed: ${String(query.queryKey[0])}`, error),
  }),
  // gcTime must cover maxAge, or restored queries are dropped before first use.
  defaultOptions: { queries: { gcTime: ONE_DAY } },
});

export const persistOptions = {
  persister: createSyncStoragePersister({ storage: kvStorage }),
  maxAge: ONE_DAY,
  buster: CACHE_VERSION,
  // City searches stay in memory only.
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) =>
      query.queryKey[0] === 'weather' && defaultShouldDehydrateQuery(query),
  },
};
