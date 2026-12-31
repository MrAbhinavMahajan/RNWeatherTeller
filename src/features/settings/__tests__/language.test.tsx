import { Alert, I18nManager } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { DEFAULT_SETTINGS, type Language } from '@/core/domain/settings';
import { i18n, initI18n } from '@/core/i18n';

import { useLanguageSync } from '../language';
import { useSettingsStore } from '../store';

jest.mock('@/core/storage/kv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));
jest.mock('../device', () => ({
  deviceLocale: () => ({ languageCode: 'en', regionCode: 'US', temperatureUnit: null, uses24hourClock: null }),
}));

function Probe() {
  useLanguageSync();
  return null;
}

let probe: ReactTestRenderer;
const languageChanged = jest.fn();
const select = (language: Language) => act(async () => useSettingsStore.getState().update({ language }));

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  initI18n('en');
  i18n.on('languageChanged', languageChanged);
});

beforeEach(async () => {
  useSettingsStore.setState(DEFAULT_SETTINGS);
  await act(async () => {
    probe = create(<Probe />);
  });
  languageChanged.mockClear();
  jest.spyOn(Alert, 'alert').mockClear().mockImplementation(() => undefined);
  jest.spyOn(I18nManager, 'forceRTL').mockClear().mockImplementation(() => undefined);
});

afterEach(() => act(async () => probe.unmount()));

describe('useLanguageSync', () => {
  it('changes the language one time for each selection', async () => {
    await select('hi');
    expect(i18n.language).toBe('hi');
    expect(languageChanged).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('asks one time for a reload, in the new language, when the direction changes', async () => {
    await select('ar');
    expect(I18nManager.forceRTL).toHaveBeenLastCalledWith(true);
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith('سيتغيّر اتجاه النص', expect.any(String), expect.any(Array));
  });

  it('cancels the pending direction when the user returns to English before a reload', async () => {
    await select('ar');
    await select('en');
    expect(I18nManager.forceRTL).toHaveBeenLastCalledWith(false);
  });
});
