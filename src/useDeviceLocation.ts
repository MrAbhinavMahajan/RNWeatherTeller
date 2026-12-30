import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useEffect, useState} from 'react';
import {AppState, PermissionsAndroid, Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import type {Coordinates} from './weatherApi';

const ANDROID_PERMISSIONS = [
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
];

/** Rounds to about 1 km, so small position changes do not reload the weather. */
const roundCoordinate = (degrees: number) => Math.round(degrees * 100) / 100;

export type LocationPermission = 'checking' | 'granted' | 'denied';

/** `prompt: false` reads the permission and never shows the system prompt. */
async function hasLocationPermission(prompt: boolean): Promise<boolean> {
  if (Platform.OS === 'ios') {
    // iOS shows its prompt one time only. Later calls return the stored answer.
    return (await Geolocation.requestAuthorization('whenInUse')) === 'granted';
  }
  // Approximate location is sufficient, so one granted permission is enough.
  if (prompt) {
    const results = await PermissionsAndroid.requestMultiple(
      ANDROID_PERMISSIONS,
    );
    return ANDROID_PERMISSIONS.some(
      permission => results[permission] === PermissionsAndroid.RESULTS.GRANTED,
    );
  }
  const checks = await Promise.all(
    ANDROID_PERMISSIONS.map(permission => PermissionsAndroid.check(permission)),
  );
  return checks.includes(true);
}

/**
 * Requests the location permission on mount.
 * Reads the permission again when the app returns from the Settings app.
 * Reads the device position on each screen focus while `enabled` is true.
 */
export function useDeviceLocation(enabled: boolean) {
  const [permission, setPermission] = useState<LocationPermission>('checking');
  const [coordinates, setCoordinates] = useState<Coordinates>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const update = (prompt: boolean) =>
      hasLocationPermission(prompt)
        .then(granted => setPermission(granted ? 'granted' : 'denied'))
        .catch(() => setPermission('denied'));

    update(true);
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') {
        update(false);
      }
    });
    return () => subscription.remove();
  }, []);

  const retry = useCallback(() => {
    setFailed(false);
    Geolocation.getCurrentPosition(
      ({coords}) =>
        setCoordinates({
          latitude: roundCoordinate(coords.latitude),
          longitude: roundCoordinate(coords.longitude),
        }),
      () => setFailed(true),
      {enableHighAccuracy: false, timeout: 15000, maximumAge: 10000},
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (enabled && permission === 'granted') {
        retry();
      }
    }, [enabled, permission, retry]),
  );

  return {permission, coordinates, failed, retry};
}
