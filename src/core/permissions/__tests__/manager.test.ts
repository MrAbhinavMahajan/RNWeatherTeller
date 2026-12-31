import { createPermissionManager } from '../manager';
import { usePermissionStore } from '../store';
import type { PermissionAdapter, PermissionId, PermissionState } from '../types';

jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));

const openSettings = jest.fn();
let log: string[];

function fake(
  id: PermissionId,
  state: PermissionState,
  answer: PermissionState = 'granted',
  rest: Partial<PermissionAdapter> = {},
): PermissionAdapter {
  let current = state;
  return {
    check: async () => current,
    request: async () => {
      log.push(`request ${id}`);
      current = answer;
      return current;
    },
    ...rest,
  };
}

function managerWith(overrides: Partial<Record<PermissionId, PermissionAdapter>>) {
  return createPermissionManager(
    {
      locationForeground: fake('locationForeground', 'granted'),
      locationBackground: fake('locationBackground', 'granted'),
      notifications: fake('notifications', 'granted'),
      exactAlarm: fake('exactAlarm', 'granted'),
      ...overrides,
    },
    openSettings,
  );
}

/** Answers prompts in order as they appear. */
function answerPrompts(...answers: boolean[]) {
  return usePermissionStore.subscribe(({ prompt }, previous) => {
    if (!prompt || prompt === previous.prompt) return;
    log.push(`${prompt.kind} ${prompt.id}`);
    void Promise.resolve().then(() => prompt.answer(answers.shift() ?? false));
  });
}

let unsubscribe = () => {};
const answers = (...list: boolean[]) => {
  unsubscribe = answerPrompts(...list);
};

beforeEach(() => {
  log = [];
  openSettings.mockClear();
  usePermissionStore.setState({ states: {}, declines: {}, prompt: null });
});
afterEach(() => unsubscribe());

describe('ensure', () => {
  it('returns a usable permission with no prompt', async () => {
    answers();
    const manager = managerWith({ locationForeground: fake('locationForeground', 'limited') });
    await expect(manager.ensure('locationForeground', 'app')).resolves.toBe('limited');
    expect(log).toEqual([]);
  });

  it('goes directly to the system dialog after a tap', async () => {
    answers();
    const manager = managerWith({ locationForeground: fake('locationForeground', 'undetermined') });
    await expect(manager.ensure('locationForeground', 'tap')).resolves.toBe('granted');
    expect(log).toEqual(['request locationForeground']);
    expect(usePermissionStore.getState().states.locationForeground).toBe('granted');
  });

  it('starts a cooldown after "Not now", and does not use up the system dialog', async () => {
    answers(false);
    const manager = managerWith({ notifications: fake('notifications', 'undetermined') });
    await expect(manager.ensure('notifications', 'app')).resolves.toBe('undetermined');
    await expect(manager.ensure('notifications', 'app')).resolves.toBe('undetermined');
    expect(log).toEqual(['explain notifications']);
    expect(usePermissionStore.getState().declines.notifications).toMatchObject({ count: 1 });
  });

  it('clears the cooldown when the user grants the permission', async () => {
    answers();
    usePermissionStore.setState({ declines: { notifications: { count: 2, lastAt: Date.now() } } });
    await managerWith({ notifications: fake('notifications', 'undetermined') }).ensure(
      'notifications',
      'tap',
    );
    expect(usePermissionStore.getState().declines.notifications).toBeUndefined();
  });

  it('offers the system settings when the permission is blocked', async () => {
    answers(true, false);
    const manager = managerWith({ locationForeground: fake('locationForeground', 'blocked') });
    await expect(manager.ensure('locationForeground', 'tap')).resolves.toBe('blocked');
    await manager.ensure('locationForeground', 'tap');
    expect(log).toEqual(['settings locationForeground', 'settings locationForeground']);
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  it('asks for the prerequisite first, and explains background location after a tap', async () => {
    answers(true);
    const background = fake('locationBackground', 'undetermined', 'granted', {
      prerequisite: 'locationForeground',
      alwaysExplain: true,
    });
    const manager = managerWith({
      locationForeground: fake('locationForeground', 'undetermined'),
      locationBackground: background,
    });
    await expect(manager.ensure('locationBackground', 'tap')).resolves.toBe('granted');
    expect(log).toEqual([
      'request locationForeground',
      'explain locationBackground',
      'request locationBackground',
    ]);
  });

  it('stops when the prerequisite is denied', async () => {
    answers();
    const manager = managerWith({
      notifications: fake('notifications', 'undetermined', 'blocked'),
      exactAlarm: fake('exactAlarm', 'denied_can_ask', 'granted', {
        prerequisite: 'notifications',
      }),
    });
    await expect(manager.ensure('exactAlarm', 'tap')).resolves.toBe('denied_can_ask');
    expect(log).toEqual(['request notifications']);
  });

  it('does not ask for the prerequisite in a cooldown', async () => {
    answers(true, true);
    usePermissionStore.setState({ declines: { exactAlarm: { count: 1, lastAt: Date.now() } } });
    const manager = managerWith({
      notifications: fake('notifications', 'undetermined'),
      exactAlarm: fake('exactAlarm', 'denied_can_ask', 'granted', {
        prerequisite: 'notifications',
      }),
    });
    await manager.ensure('exactAlarm', 'app');
    expect(log).toEqual([]);
  });

  it('shows one prompt at a time, in the order of the requests', async () => {
    answers(true, true);
    const manager = managerWith({
      notifications: fake('notifications', 'undetermined'),
      locationForeground: fake('locationForeground', 'undetermined'),
    });
    await Promise.all([
      manager.ensure('notifications', 'app'),
      manager.ensure('locationForeground', 'app'),
    ]);
    expect(log).toEqual([
      'explain notifications',
      'request notifications',
      'explain locationForeground',
      'request locationForeground',
    ]);
  });

  it('reports a permission that this build does not declare as unavailable', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const undeclared = fake('locationBackground', 'undetermined', 'granted', {
      check: () => Promise.reject(new Error('Not declared')),
    });
    const manager = managerWith({ locationBackground: undeclared });
    await expect(manager.ensure('locationBackground', 'tap')).resolves.toBe('unavailable');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

it('ignores a late second answer, so a closing sheet cannot decline the next prompt', async () => {
  const manager = managerWith({
    notifications: fake('notifications', 'undetermined'),
    locationForeground: fake('locationForeground', 'undetermined'),
  });
  const first = manager.ensure('notifications', 'app');
  const second = manager.ensure('locationForeground', 'app');
  await new Promise(process.nextTick);
  const prompt = usePermissionStore.getState().prompt;
  prompt?.answer(true);
  await first;
  await new Promise(process.nextTick);
  prompt?.answer(false);
  expect(usePermissionStore.getState().prompt?.id).toBe('locationForeground');
  usePermissionStore.getState().prompt?.answer(true);
  await expect(second).resolves.toBe('granted');
});
