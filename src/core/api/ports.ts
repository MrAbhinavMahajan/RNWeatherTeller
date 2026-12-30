import type { GeoLocation, WeatherSnapshot } from '@/core/domain/weather';

export interface WeatherProvider {
  getSnapshot(location: GeoLocation, signal?: AbortSignal): Promise<WeatherSnapshot>;
}

export interface GeocodingProvider {
  search(query: string, signal?: AbortSignal): Promise<GeoLocation[]>;
}
