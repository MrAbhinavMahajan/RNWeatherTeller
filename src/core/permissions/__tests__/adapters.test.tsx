import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { act, create } from 'react-test-renderer';

import { initI18n } from '@core/i18n';

import { locationForeground } from '../adapters/location';
import { exactAlarm, notifications } from '../adapters/notifications';
import { usePermission, usePermissionSync } from '../hooks';
import { usePermissionStore } from '../store';

jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));
jest.mock('expo-location');
jest.mock('expo-notifications', () => ({
  IosAuthorizationStatus: { AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
  AndroidImportance: { DEFAULT: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExactAlarmPermissionsAsync: jest.fn(),
  requestExactAlarmPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

const granted = { granted: true, canAskAgain: true, status: 'granted', expires: 'never' };
const denied = { ...granted, granted: false, status: 'denied' };
const answer = (mock: unknown, value: object) => (mock as jest.Mock).mockResolvedValue(value);

beforeAll(() => initI18n('en'));

describe('location adapter', () => {
  it.each([
    [{ ios: { scope: 'whenInUse', accuracy: 'full' } }, 'granted'],
    [{ ios: { scope: 'whenInUse', accuracy: 'reduced' } }, 'limited'],
    [{ android: { accuracy: 'coarse' } }, 'limited'],
    [{ android: { accuracy: 'fine' } }, 'granted'],
  ])('maps %j to %s', async (details, state) => {
    answer(Location.getForegroundPermissionsAsync, { ...granted, ...details });
    await expect(locationForeground.check()).resolves.toBe(state);
  });
});

describe('notification adapter', () => {
  const os = Platform.OS;
  afterEach(() => {
    Platform.OS = os;
  });

  it('maps a provisional iOS permission to limited', async () => {
    answer(Notifications.getPermissionsAsync, { ...granted, ios: { status: 3 } });
    await expect(notifications.check()).resolves.toBe('limited');
  });

  it('creates the Android channel before the system dialog', async () => {
    Platform.OS = 'android';
    answer(Notifications.requestPermissionsAsync, granted);
    await notifications.request();
    const [channel] = jest.mocked(Notifications.setNotificationChannelAsync).mock
      .invocationCallOrder;
    const [dialog] = jest.mocked(Notifications.requestPermissionsAsync).mock.invocationCallOrder;
    expect(channel).toBeLessThan(dialog ?? 0);
  });

  it('reports exact alarms that the app does not declare as blocked', async () => {
    answer(Notifications.getExactAlarmPermissionsAsync, { ...denied, canAskAgain: false });
    await expect(exactAlarm.check()).resolves.toBe('blocked');
  });
});

it('reads a known permission again when the app returns to the foreground', async () => {
  let onChange: (state: 'active' | 'background') => void = () => undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    onChange = listener;
    return { remove: () => undefined };
  });
  function Probe() {
    usePermissionSync();
    usePermission('locationForeground');
    return null;
  }
  answer(Location.getForegroundPermissionsAsync, denied);
  answer(Notifications.getPermissionsAsync, granted);
  jest.mocked(Notifications.getPermissionsAsync).mockClear();
  await act(async () => {
    create(<Probe />);
  });
  expect(usePermissionStore.getState().states).toEqual({ locationForeground: 'denied_can_ask' });

  answer(Location.getForegroundPermissionsAsync, granted);
  await act(async () => onChange('background'));
  expect(usePermissionStore.getState().states.locationForeground).toBe('denied_can_ask');
  await act(async () => onChange('active'));
  expect(usePermissionStore.getState().states).toEqual({ locationForeground: 'granted' });
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
});
