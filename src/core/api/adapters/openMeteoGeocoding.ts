import type { GeoLocation } from '@/core/domain/weather';

import type { GeocodingProvider } from '../ports';
import { openMeteoGeocodingSchema, type OpenMeteoGeocoding } from '../schemas';
import { getJson } from './openMeteo';

const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

export function toLocations(dto: OpenMeteoGeocoding): GeoLocation[] {
  return (dto.results ?? []).map((result) => ({
    id: String(result.id),
    name: result.name,
    detail: [result.admin1, result.country].filter(Boolean).join(', '),
    latitude: result.latitude,
    longitude: result.longitude,
  }));
}

export const openMeteoGeocodingProvider: GeocodingProvider = {
  async search(query, language, signal) {
    const json = await getJson(ENDPOINT, { name: query, count: '8', language }, signal);
    return toLocations(openMeteoGeocodingSchema.parse(json));
  },
};
