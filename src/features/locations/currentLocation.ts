import * as Location from 'expo-location';

import type { GeoLocation } from '@/core/domain/weather';

/** About 1 km. Weather does not need a more exact position, so none leaves the device. */
const COORDINATE_DECIMALS = 2;

function coarse(degrees: number): number {
  return Number(degrees.toFixed(COORDINATE_DECIMALS));
}

/**
 * Returns null when the user does not give location permission.
 * `name` is empty when the device has no place name. The UI then shows a translated label.
 */
export async function getCurrentCity(): Promise<GeoLocation | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;

  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  const [place] = await Location.reverseGeocodeAsync(coords);
  return {
    id: 'gps',
    name: place?.city ?? place?.district ?? place?.region ?? '',
    detail: '',
    latitude: coarse(coords.latitude),
    longitude: coarse(coords.longitude),
  };
}
