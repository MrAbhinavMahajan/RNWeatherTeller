import { queryOptions } from '@tanstack/react-query';

import type { GeoLocation } from '@core/domain/weather';

import { weatherProvider } from './provider';

const TEN_MINUTES = 10 * 60_000;

export function weatherQuery(location: GeoLocation) {
  return queryOptions({
    queryKey: ['weather', location.id, location.latitude, location.longitude],
    queryFn: ({ signal }) => weatherProvider.getSnapshot(location, signal),
    staleTime: TEN_MINUTES,
    refetchInterval: TEN_MINUTES,
  });
}
