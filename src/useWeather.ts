import {useEffect, useState} from 'react';
import {Coordinates, fetchWeather, Weather} from './weatherApi';

type WeatherState = {weather?: Weather; error?: string};

/** Loads the weather for the coordinates. Shows the last weather during a reload. */
export function useWeather(coordinates?: Coordinates): WeatherState {
  const [state, setState] = useState<WeatherState>({});
  const {latitude, longitude} = coordinates ?? {};

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) {
      return;
    }
    const controller = new AbortController();

    fetchWeather({latitude, longitude}, controller.signal)
      .then(weather => setState({weather}))
      .catch((error: Error) => {
        if (!controller.signal.aborted) {
          setState({error: error.message});
        }
      });

    return () => controller.abort();
  }, [latitude, longitude]);

  return state;
}
