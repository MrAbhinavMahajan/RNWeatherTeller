import { SkyCanvas } from '@features/atmosphere/SkyCanvas';
import { CityPager } from '@features/locations/CityPager';
import { GPS_CITY_ID } from '@features/locations/currentLocation';
import { LanguageSuggestion } from '@features/locations/LanguageSuggestion';
import { WeatherScreen } from '@features/weather/WeatherScreen';

export default function HomeRoute() {
  return (
    <CityPager
      renderCity={(city) => (
        <WeatherScreen
          location={city}
          Sky={SkyCanvas}
          Banner={city.id === GPS_CITY_ID ? LanguageSuggestion : undefined}
        />
      )}
    />
  );
}
