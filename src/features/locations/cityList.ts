import type { GeoLocation } from '@core/domain/weather';

export interface CityList {
  cities: GeoLocation[];
  activeId: string;
}

/** The city of the device position. */
export const GPS_CITY_ID = 'gps';
/** The city of the IP address, from the first launch. */
export const IP_CITY_ID = 'ip';
const DEFAULT_CITY_ID = 'zurich';

export const INITIAL_CITY_LIST: CityList = {
  cities: [
    {
      id: DEFAULT_CITY_ID,
      name: 'Zürich',
      detail: 'Zürich, Switzerland',
      latitude: 47.3769,
      longitude: 8.5417,
    },
  ],
  activeId: DEFAULT_CITY_ID,
};

/** Adds the city and makes it active. A city with the same id is replaced in its position. */
export function addCity(list: CityList, city: GeoLocation): CityList {
  const exists = list.cities.some((saved) => saved.id === city.id);
  return {
    cities: exists
      ? list.cities.map((saved) => (saved.id === city.id ? city : saved))
      : [...list.cities, city],
    activeId: city.id,
  };
}

/** True until the first launch finds a city, or the user adds one. */
export function needsFirstCity({ cities }: CityList): boolean {
  return cities.length === 1 && cities[0]?.id === DEFAULT_CITY_ID;
}

/**
 * Puts the city of the first launch in place of the default. The order of the answers has no effect:
 * a GPS city also replaces an IP city, and nothing replaces a list that the user changed.
 */
export function placeFirstCity(list: CityList, city: GeoLocation): CityList {
  const betterThanIp =
    city.id === GPS_CITY_ID && list.cities.length === 1 && list.cities[0]?.id === IP_CITY_ID;
  return needsFirstCity(list) || betterThanIp ? { cities: [city], activeId: city.id } : list;
}

/** The city of the widget and the alerts: the device position, or else the first city. */
export function homeCity({ cities }: CityList): GeoLocation | undefined {
  return cities.find((city) => city.id === GPS_CITY_ID) ?? cities[0];
}

/** The last city stays: the app always has one city to show. */
export function removeCity(list: CityList, id: string): CityList {
  const index = list.cities.findIndex((city) => city.id === id);
  const cities = list.cities.filter((city) => city.id !== id);
  const neighbour = cities[Math.min(index, cities.length - 1)];
  if (!neighbour) return list;
  return { cities, activeId: list.activeId === id ? neighbour.id : list.activeId };
}

/** Moves the city one position: -1 = up, 1 = down. */
export function moveCity(list: CityList, id: string, step: -1 | 1): CityList {
  const from = list.cities.findIndex((city) => city.id === id);
  const city = list.cities[from];
  const other = list.cities[from + step];
  if (!city || !other) return list;
  const cities = [...list.cities];
  cities[from] = other;
  cities[from + step] = city;
  return { ...list, cities };
}
