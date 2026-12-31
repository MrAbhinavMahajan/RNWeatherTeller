import { lazy, Suspense } from 'react';

import { useLocations } from '@features/locations/store';

const SettingsScreen = lazy(() =>
  import('@features/settings/SettingsScreen').then((module) => ({
    default: module.SettingsScreen,
  })),
);

export default function SettingsRoute() {
  const gpsRegion = useLocations((state) => state.gpsRegion);
  return (
    <Suspense>
      <SettingsScreen gpsRegion={gpsRegion} />
    </Suspense>
  );
}
