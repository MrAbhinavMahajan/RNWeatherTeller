import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useEffect, useState} from 'react';
import {Alert, PermissionsAndroid, Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import type {Coordinates} from './weatherApi';

/** `blocked`: the system does not show the permission prompt again. */
export type LocationPermission = 'checking' | 'granted' | 'denied' | 'blocked';

async function requestLocationPermission(): Promise<LocationPermission> {
  if (Platform.OS === 'ios') {
    const result = await Geolocation.requestAuthorization('whenInUse');
    return result === 'granted' ? 'granted' : 'denied';
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
  if (result === PermissionsAndroid.RESULTS.GRANTED) {
    return 'granted';
  }
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
    ? 'blocked'
    : 'denied';
}

/**
 * Requests the location permission one time on mount.
 * Reads the device position on each screen focus while `enabled` is true.
 */
export function useDeviceLocation(enabled: boolean) {
  const [permission, setPermission] = useState<LocationPermission>('checking');
  const [coordinates, setCoordinates] = useState<Coordinates>();
  const [error, setError] = useState<string>();

  const requestPermission = useCallback(() => {
    requestLocationPermission()
      .then(setPermission)
      .catch(() => setPermission('denied'));
  }, []);

  useEffect(requestPermission, [requestPermission]);

  useEffect(() => {
    if (permission === 'denied') {
      Alert.alert(
        'Alert',
        'Please grant location access to use weather teller',
        [{text: 'ok', onPress: requestPermission}],
      );
    }
  }, [permission, requestPermission]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled || permission !== 'granted') {
        return;
      }
      Geolocation.getCurrentPosition(
        ({coords: {latitude, longitude}}) => {
          setCoordinates({latitude, longitude});
          setError(undefined);
        },
        positionError => setError(positionError.message),
        {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000},
      );
    }, [enabled, permission]),
  );

  return {permission, coordinates, error};
}
