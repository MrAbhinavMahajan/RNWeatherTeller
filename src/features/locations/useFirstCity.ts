import { useEffect } from 'react';

import { ipLocationProvider } from '@core/api/provider';
import { logger } from '@core/telemetry/logger';

import { IP_CITY_ID, needsFirstCity, placeFirstCity } from './cityList';
import { getCurrentCity } from './currentLocation';
import { useLocations } from './store';

async function placeFromIp(): Promise<void> {
  const place = await ipLocationProvider.locate();
  useLocations.setState((list) => placeFirstCity(list, { ...place, id: IP_CITY_ID }));
}

async function placeFromGps(): Promise<void> {
  const place = await getCurrentCity('app');
  if (!place) return;
  useLocations.setState((list) => {
    const placed = placeFirstCity(list, place.city);
    return placed === list ? list : { ...placed, gpsRegion: place.region };
  });
}

/**
 * On the first launch, asks the IP address and the GPS at the same time. The IP city shows at once,
 * and the more exact GPS city replaces it. If both fail, the next launch tries again.
 */
export function useFirstCity(): void {
  useEffect(() => {
    if (!needsFirstCity(useLocations.getState())) return;
    for (const place of [placeFromIp, placeFromGps]) {
      place().catch((error: unknown) => logger.warn('The first city is not available', error));
    }
  }, []);
}
