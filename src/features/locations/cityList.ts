import type { GeoLocation } from '@core/domain/weather';

export interface CityList {
  cities: GeoLocation[];
  activeId: string;
}

export const INITIAL_CITY_LIST: CityList = {
  cities: [
    {
      id: 'zurich',
      name: 'Zürich',
      detail: 'Zürich, Switzerland',
      latitude: 47.3769,
      longitude: 8.5417,
    },
  ],
  activeId: 'zurich',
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
