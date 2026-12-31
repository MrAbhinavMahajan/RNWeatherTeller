import * as Location from 'expo-location';

import { stateFrom } from '../rules';
import type { PermissionAdapter } from '../types';

function toState(response: Location.LocationPermissionResponse) {
  const approximate =
    response.ios?.accuracy === 'reduced' || response.android?.accuracy === 'coarse';
  return stateFrom(response, response.granted && approximate);
}

export const locationForeground: PermissionAdapter = {
  check: async () => toState(await Location.getForegroundPermissionsAsync()),
  request: async () => toState(await Location.requestForegroundPermissionsAsync()),
};

/** Reports `unavailable` until `app.json` declares background location. No feature needs it yet. */
export const locationBackground: PermissionAdapter = {
  prerequisite: 'locationForeground',
  alwaysExplain: true,
  check: async () => toState(await Location.getBackgroundPermissionsAsync()),
  request: async () => toState(await Location.requestBackgroundPermissionsAsync()),
};
