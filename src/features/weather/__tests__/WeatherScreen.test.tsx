import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { DEFAULT_SETTINGS } from '@core/domain/settings';
import type { WeatherSnapshot } from '@core/domain/weather';
import { dayAt, hourAt, NOON, snapshotWith } from '@core/engines/__fixtures__/weather';
import { initI18n } from '@core/i18n';
import { useSettingsStore } from '@core/settings/store';

import { DayRow } from '../bento/cards/DayRow';
import { WeatherScreen } from '../WeatherScreen';

jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
const mockSnapshot: {
  data?: WeatherSnapshot;
  isError: boolean;
  dataUpdatedAt: number;
  errorUpdatedAt: number;
} = { isError: false, dataUpdatedAt: 0, errorUpdatedAt: 0 };
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: () => mockSnapshot,
}));

const PHONE = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, bottom: 34, left: 0, right: 0 },
};
const zurich = { id: 'z', name: 'Zürich', detail: '', latitude: 47, longitude: 8 };

let tree: ReactTestRenderer;
/** All text on the screen, in order. */
const text = () => JSON.stringify(tree.toJSON());

beforeAll(async () => {
  jest.spyOn(Date, 'now').mockReturnValue(NOON);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  initI18n('en');
  useSettingsStore.setState({
    ...DEFAULT_SETTINGS,
    aqiStandard: 'us_epa',
    units: { ...DEFAULT_SETTINGS.units, temp: 'c' },
  });
  mockSnapshot.data = {
    ...snapshotWith(
      {},
      Array.from({ length: 72 }, (_, i) => hourAt(i - 36, { temperatureC: 15 })),
    ),
    daily: [dayAt(-1), dayAt(0), dayAt(1, { precipProbabilityPct: 60 })],
    nowcast: [0, 0, 0.4, 0.4].map((precipMm, i) => ({ time: NOON + i * 900_000, precipMm })),
    airQuality: { usAqi: 42, europeanAqi: 20, pm25: 9, pm10: 14 },
  };
  await act(async () => {
    tree = create(screen());
  });
});

function screen() {
  return (
    <SafeAreaProvider initialMetrics={PHONE}>
      <GestureHandlerRootView>
        <WeatherScreen location={zurich} Sky={() => null} visible />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

describe('WeatherScreen', () => {
  it('renders the hero and every lazy card', () => {
    for (const part of ['Next hour', 'US AQI', 'UV index', 'Sun', 'Wind', '7 days', 'Zürich']) {
      expect(text()).toContain(`"${part}`);
    }
  });

  it('opens one day of the week at a time', async () => {
    const rows = () => tree.root.findAllByType(DayRow);
    const toggle = (index: number) => act(async () => rows()[index]?.props.onToggle());
    const open = () => rows().map((row) => row.props.open);

    expect(rows()).toHaveLength(2);
    await toggle(0);
    expect(open()).toEqual([true, false]);
    await toggle(1);
    expect(open()).toEqual([false, true]);
    await toggle(1);
    expect(open()).toEqual([false, false]);
  });

  it('shows the present hour of an old forecast when the refresh fails', async () => {
    Object.assign(mockSnapshot, { isError: true, errorUpdatedAt: NOON + 10 * 3_600_000 });
    await act(async () => tree.update(screen()));
    expect(text()).toContain('Offline. Last update');
    expect(text()).not.toContain('Next hour');
  });
});
