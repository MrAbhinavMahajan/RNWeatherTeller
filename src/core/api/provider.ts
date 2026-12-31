import { geoJsProvider } from './adapters/geoJs';
import { openMeteoProvider } from './adapters/openMeteo';
import { openMeteoGeocodingProvider } from './adapters/openMeteoGeocoding';
import type { GeocodingProvider, IpLocationProvider, WeatherProvider } from './ports';

/** Composition root: the one place that selects providers. */
export const weatherProvider: WeatherProvider = openMeteoProvider;
export const ipLocationProvider: IpLocationProvider = geoJsProvider;
export const geocodingProvider: GeocodingProvider = openMeteoGeocodingProvider;
