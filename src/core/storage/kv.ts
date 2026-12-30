import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV({ id: 'aether' });

/** Synchronous Web Storage shape, as the TanStack Query persister expects. */
export const kvStorage = {
  getItem: (key: string): string | null => mmkv.getString(key) ?? null,
  setItem: (key: string, value: string): void => mmkv.set(key, value),
  removeItem: (key: string): void => {
    mmkv.remove(key);
  },
};
