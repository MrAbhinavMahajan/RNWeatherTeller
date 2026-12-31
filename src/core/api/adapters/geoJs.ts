import { getJson } from '../http';
import type { IpLocationProvider } from '../ports';
import { geoJsSchema } from '../schemas';

const ENDPOINT = 'https://get.geojs.io/v1/ip/geo.json';

export const geoJsProvider: IpLocationProvider = {
  async locate(signal) {
    const dto = geoJsSchema.parse(await getJson(ENDPOINT, {}, signal));
    return {
      name: dto.city,
      detail: [dto.region, dto.country].filter(Boolean).join(', '),
      latitude: dto.latitude,
      longitude: dto.longitude,
    };
  },
};
