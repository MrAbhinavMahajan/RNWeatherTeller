import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { GeoLocation } from '@core/domain/weather';
import { kvStorage } from '@core/storage/mmkv';

import { addCity, INITIAL_CITY_LIST, moveCity, removeCity, type CityList } from './cityList';

interface LocationsStore extends CityList {
  /** ISO 3166 region of the last GPS fix. It drives the language suggestion only. */
  gpsRegion: string | null;
  add: (city: GeoLocation) => void;
  addGpsCity: (city: GeoLocation, region: string | null) => void;
  remove: (id: string) => void;
  move: (id: string, step: -1 | 1) => void;
  setActive: (id: string) => void;
}

export const useLocations = create<LocationsStore>()(
  persist(
    (set) => ({
      ...INITIAL_CITY_LIST,
      gpsRegion: null,
      add: (city) => set((list) => addCity(list, city)),
      addGpsCity: (city, gpsRegion) => set((list) => ({ ...addCity(list, city), gpsRegion })),
      remove: (id) => set((list) => removeCity(list, id)),
      move: (id, step) => set((list) => moveCity(list, id, step)),
      setActive: (activeId) => set({ activeId }),
    }),
    { name: 'locations', storage: createJSONStorage(() => kvStorage) },
  ),
);
