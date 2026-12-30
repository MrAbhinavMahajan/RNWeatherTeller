import { useQuery } from '@tanstack/react-query';

import { weatherProvider } from '@/core/api/provider';
import type { GeoLocation } from '@/core/domain/weather';

const TEN_MINUTES = 10 * 60_000;

export function useWeather(location: GeoLocation) {
  return useQuery({
    queryKey: ['weather', location.id, location.latitude, location.longitude],
    queryFn: ({ signal }) => weatherProvider.getSnapshot(location, signal),
    staleTime: TEN_MINUTES,
    refetchInterval: TEN_MINUTES,
  });
}
