import 'expo-router/entry';

import { homeCity } from '@features/locations/cityList';
import { useLocations } from '@features/locations/store';
import { defineBackgroundRefresh } from '@features/surfaces/backgroundRefresh';

// Not in a route file: a background start renders no route, so no route file runs.
defineBackgroundRefresh(() => homeCity(useLocations.getState()));
