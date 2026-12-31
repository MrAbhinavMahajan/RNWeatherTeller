import { lazy, Suspense } from 'react';

import type { GeoLocation } from '@core/domain/weather';
import { useSimulator, toggleSimulator } from '@features/atmosphere/simulatorStore';
import { SkyStage } from '@features/atmosphere/SkyStage';
import { CityPager } from '@features/locations/CityPager';
import { GPS_CITY_ID, homeCity } from '@features/locations/cityList';
import { LanguageSuggestion } from '@features/locations/LanguageSuggestion';
import { useLocations } from '@features/locations/store';
import { useFirstCity } from '@features/locations/useFirstCity';
import { useSurfaces } from '@features/surfaces/useSurfaces';
import { WeatherScreen } from '@features/weather/WeatherScreen';

const WeatherSimulator = lazy(() =>
  import('@features/atmosphere/WeatherSimulator').then((module) => ({
    default: module.WeatherSimulator,
  })),
);

/** A component of its own, so that a new forecast does not render the pager. */
function Surfaces({ city }: { city: GeoLocation }) {
  useSurfaces(city);
  return null;
}

export default function HomeRoute() {
  const { open, scene } = useSimulator();
  const home = useLocations(homeCity);
  useFirstCity();

  return (
    <>
      {home && <Surfaces city={home} />}
      <CityPager
        renderCity={(city, visible) => (
          <WeatherScreen
            location={city}
            visible={visible}
            Sky={SkyStage}
            Banner={city.id === GPS_CITY_ID ? LanguageSuggestion : undefined}
            scene={scene}
            onLongPressCity={__DEV__ ? toggleSimulator : undefined}
          />
        )}
      />
      {__DEV__ && open && (
        <Suspense>
          <WeatherSimulator />
        </Suspense>
      )}
    </>
  );
}
