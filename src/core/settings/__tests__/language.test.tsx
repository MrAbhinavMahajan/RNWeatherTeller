import { Alert, I18nManager } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { DEFAULT_SETTINGS, type Settings } from '@core/domain/settings';
import { i18n, initI18n } from '@core/i18n';

import { selectLanguage, useLanguageSync } from '../language';
import { useSettingsStore } from '../store';

jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));
const mockReload = jest.fn();
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: () => mockReload() }));
jest.mock('../device', () => ({
  deviceLocale: () => ({
    languageCodes: ['en'],
    regionCode: 'US',
    temperatureUnit: null,
    uses24hourClock: null,
  }),
}));

function Probe() {
  useLanguageSync();
  return null;
}

let probe: ReactTestRenderer;
const languageChanged = jest.fn();
const select = (choice: Settings['language']) => act(async () => selectLanguage(choice));
const pressAlertButton = (index: number) =>
  act(async () => jest.mocked(Alert.alert).mock.lastCall?.[2]?.[index]?.onPress?.());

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
  mockReload.mockClear();
  jest
    .spyOn(Alert, 'alert')
    .mockClear()
    .mockImplementation(() => undefined);
  jest
    .spyOn(I18nManager, 'forceRTL')
    .mockClear()
    .mockImplementation(() => undefined);
});

afterEach(() => act(async () => probe.unmount()));

describe('useLanguageSync', () => {
  it('changes the language one time for each selection', async () => {
    await select('hi');
    expect(i18n.language).toBe('hi');
    expect(languageChanged).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('changes nothing when the user cancels a change of direction', async () => {
    await select('ar');
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    await pressAlertButton(0);
    expect(useSettingsStore.getState().language).toBe('system');
    expect(I18nManager.forceRTL).not.toHaveBeenCalled();
    expect(mockReload).not.toHaveBeenCalled();
  });

  it('saves the language, sets the direction and reloads one time after a confirmation', async () => {
    await select('ar');
    await pressAlertButton(1);
    expect(useSettingsStore.getState().language).toBe('ar');
    expect(i18n.language).toBe('ar');
    expect(I18nManager.forceRTL).toHaveBeenCalledWith(true);
    expect(mockReload).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });
});

describe('dismissRegion', () => {
  it('adds each region and keeps the earlier ones', () => {
    useSettingsStore.getState().dismissRegion('IN-KA');
    useSettingsStore.getState().dismissRegion('CH-GE');
    expect(useSettingsStore.getState().dismissedRegions).toEqual(['IN-KA', 'CH-GE']);
  });
});
