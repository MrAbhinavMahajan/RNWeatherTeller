import { toLocations } from '@core/api/adapters/openMeteoGeocoding';
import { openMeteoGeocodingSchema } from '@core/api/schemas';
import type { GeoLocation } from '@core/domain/weather';

import {
  addCity,
  GPS_CITY_ID,
  INITIAL_CITY_LIST,
  IP_CITY_ID,
  moveCity,
  needsFirstCity,
  placeFirstCity,
  removeCity,
  type CityList,
} from '../cityList';

const city = (id: string): GeoLocation => ({ id, name: id, detail: '', latitude: 1, longitude: 2 });
const list: CityList = { cities: [city('a'), city('b'), city('c')], activeId: 'b' };
const ids = (result: CityList) => result.cities.map((saved) => saved.id);

describe('addCity', () => {
  it('appends a new city and makes it active', () => {
    const result = addCity(list, city('d'));
    expect(ids(result)).toEqual(['a', 'b', 'c', 'd']);
    expect(result.activeId).toBe('d');
  });

  it('replaces a city that has the same id, in its position', () => {
    const moved = { ...city('a'), latitude: 9 };
    const result = addCity(list, moved);
    expect(result.cities).toEqual([moved, city('b'), city('c')]);
    expect(result.activeId).toBe('a');
  });
});

describe('placeFirstCity', () => {
  const ip = city(IP_CITY_ID);
  const gps = city(GPS_CITY_ID);

  it('replaces the default city', () => {
    expect(needsFirstCity(INITIAL_CITY_LIST)).toBe(true);
    const placed = placeFirstCity(INITIAL_CITY_LIST, ip);
    expect(placed).toEqual({ cities: [ip], activeId: ip.id });
    expect(needsFirstCity(placed)).toBe(false);
  });

  it('ends with the GPS city, whichever answer comes first', () => {
    const ipFirst = placeFirstCity(placeFirstCity(INITIAL_CITY_LIST, ip), gps);
    const gpsFirst = placeFirstCity(placeFirstCity(INITIAL_CITY_LIST, gps), ip);
    expect(ids(ipFirst)).toEqual([GPS_CITY_ID]);
    expect(gpsFirst).toEqual(ipFirst);
  });

  it('does not touch a list that the user changed', () => {
    const changed = addCity(INITIAL_CITY_LIST, city('a'));
    expect(placeFirstCity(changed, ip)).toBe(changed);
    expect(placeFirstCity(list, gps)).toBe(list);
  });
});

describe('removeCity', () => {
  it('keeps the active city when a different city is removed', () => {
    expect(removeCity(list, 'a')).toEqual({ cities: [city('b'), city('c')], activeId: 'b' });
  });

  it('activates the neighbour when the active city is removed', () => {
    expect(removeCity(list, 'b').activeId).toBe('c');
    expect(removeCity({ ...list, activeId: 'c' }, 'c').activeId).toBe('b');
  });

  it('does not remove the last city or an unknown city', () => {
    const single: CityList = { cities: [city('a')], activeId: 'a' };
    expect(removeCity(single, 'a')).toBe(single);
    expect(removeCity(list, 'x')).toBe(list);
  });
});

describe('moveCity', () => {
  it('moves a city up or down', () => {
    expect(ids(moveCity(list, 'b', -1))).toEqual(['b', 'a', 'c']);
    expect(ids(moveCity(list, 'b', 1))).toEqual(['a', 'c', 'b']);
  });

  it('does not move a city past an end', () => {
    expect(moveCity(list, 'a', -1)).toBe(list);
    expect(moveCity(list, 'c', 1)).toBe(list);
  });
});

describe('Open-Meteo geocoding adapter', () => {
  it('maps results and joins the region and country that are present', () => {
    const dto = openMeteoGeocodingSchema.parse({
      results: [
        {
          id: 2657896,
          name: 'Zürich',
          latitude: 47.37,
          longitude: 8.55,
          admin1: 'Zurich',
          country: 'Switzerland',
        },
        { id: 7, name: 'Atlantis', latitude: 0, longitude: 0 },
      ],
    });
    expect(toLocations(dto)).toEqual([
      {
        id: '2657896',
        name: 'Zürich',
        detail: 'Zurich, Switzerland',
        latitude: 47.37,
        longitude: 8.55,
      },
      { id: '7', name: 'Atlantis', detail: '', latitude: 0, longitude: 0 },
    ]);
  });

  it('returns an empty list when the response has no results key', () => {
    expect(toLocations(openMeteoGeocodingSchema.parse({ generationtime_ms: 0.4 }))).toEqual([]);
  });
});
