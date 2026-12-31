import * as Location from 'expo-location';

import type { GeoLocation } from '@core/domain/weather';
import { toRegionCode } from '@core/i18n/regionMap';

/** About 1 km. Weather does not need a more exact position, so none leaves the device. */
const COORDINATE_DECIMALS = 2;

function coarse(degrees: number): number {
  return Number(degrees.toFixed(COORDINATE_DECIMALS));
}

export const GPS_CITY_ID = 'gps';

export interface CurrentPlace {
  city: GeoLocation;
  /** ISO 3166-2 when the subdivision is known, else ISO 3166-1. */
  region: string | null;
}

/**
 * Returns null when the user does not give location permission.
 * `name` is empty when the device has no place name. The UI then shows a translated label.
 */
export async function getCurrentCity(): Promise<CurrentPlace | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;

  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  const [place] = await Location.reverseGeocodeAsync(coords);
  return {
    city: {
      id: GPS_CITY_ID,
      name: place?.city ?? place?.district ?? place?.region ?? '',
      detail: '',
      latitude: coarse(coords.latitude),
      longitude: coarse(coords.longitude),
    },
    region: place?.isoCountryCode ? toRegionCode(place.isoCountryCode, place.region) : null,
  };
}
