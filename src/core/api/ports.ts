import type { Language } from '@/core/domain/settings';
import type { GeoLocation, WeatherSnapshot } from '@/core/domain/weather';

export interface WeatherProvider {
  getSnapshot(location: GeoLocation, signal?: AbortSignal): Promise<WeatherSnapshot>;
}

export interface GeocodingProvider {
  /** `language` is the language of the place names in the result. */
  search(query: string, language: Language, signal?: AbortSignal): Promise<GeoLocation[]>;
}
