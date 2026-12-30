import { openMeteoProvider } from './adapters/openMeteo';
import { openMeteoGeocodingProvider } from './adapters/openMeteoGeocoding';
import type { GeocodingProvider, WeatherProvider } from './ports';

/** Composition root: the one place that selects providers. */
export const weatherProvider: WeatherProvider = openMeteoProvider;
export const geocodingProvider: GeocodingProvider = openMeteoGeocodingProvider;
