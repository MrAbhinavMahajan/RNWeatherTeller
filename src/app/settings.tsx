import { useLocations } from '@features/locations/store';
import { SettingsScreen } from '@features/settings/SettingsScreen';

export default function SettingsRoute() {
  return <SettingsScreen gpsRegion={useLocations((state) => state.gpsRegion)} />;
}
