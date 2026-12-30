import {useCallback, useEffect, useState} from 'react';
import {fetchWeather, Place, Weather} from './weatherApi';

type WeatherState = {
  weather?: Weather;
  placeKey?: string;
  failed: boolean;
  loading: boolean;
};

/**
 * Loads the weather for the place.
 * Keeps the last weather of the same place during a reload and after a failed reload.
 */
export function useWeather(place?: Place) {
  const [state, setState] = useState<WeatherState>({
    failed: false,
    loading: false,
  });
  const [attempt, setAttempt] = useState(0);
  const {latitude, longitude, name} = place ?? {};

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) {
      setState({failed: false, loading: false});
      return;
    }
    const controller = new AbortController();
    const placeKey = `${latitude},${longitude},${name}`;
    setState(previous => ({
      weather: previous.placeKey === placeKey ? previous.weather : undefined,
      placeKey,
      failed: false,
      loading: true,
    }));

    fetchWeather({latitude, longitude, name}, controller.signal)
      .then(weather =>
        setState({weather, placeKey, failed: false, loading: false}),
      )
      .catch(() => {
        if (!controller.signal.aborted) {
          setState(previous => ({...previous, failed: true, loading: false}));
        }
      });

    return () => controller.abort();
  }, [latitude, longitude, name, attempt]);

  const reload = useCallback(() => setAttempt(count => count + 1), []);

  const {weather, failed, loading} = state;
  return {weather, failed, loading, reload};
}
