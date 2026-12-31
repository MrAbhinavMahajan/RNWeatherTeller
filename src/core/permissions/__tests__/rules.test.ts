import { createQueue } from '../queue';
import { isCoolingDown, isUsable, nextStep, stateFrom } from '../rules';
import type { PermissionState } from '../types';

const DAY = 24 * 60 * 60_000;

describe('stateFrom', () => {
  it.each([
    [{ granted: false, canAskAgain: true, status: 'undetermined' }, false, 'undetermined'],
    [{ granted: true, canAskAgain: true, status: 'granted' }, false, 'granted'],
    [{ granted: true, canAskAgain: true, status: 'granted' }, true, 'limited'],
    [{ granted: false, canAskAgain: true, status: 'denied' }, false, 'denied_can_ask'],
    [{ granted: false, canAskAgain: false, status: 'denied' }, false, 'blocked'],
  ] as const)('maps %j (limited: %s) to %s', (response, limited, state) => {
    expect(stateFrom(response, limited)).toBe(state);
  });

  it('treats granted and limited as usable', () => {
    const states: PermissionState[] = [
      'undetermined',
      'granted',
      'limited',
      'denied_can_ask',
      'blocked',
      'unavailable',
    ];
    expect(states.filter(isUsable)).toEqual(['granted', 'limited']);
  });
});

describe('isCoolingDown', () => {
  it('waits 3, 14, then 60 days', () => {
    const waits = [1, 2, 3, 9].map((count) =>
      [3, 14, 60].find((days) => !isCoolingDown({ count, lastAt: 0 }, days * DAY)),
    );
    expect(waits).toEqual([3, 14, 60, 60]);
    expect(isCoolingDown({ count: 1, lastAt: 0 }, 3 * DAY - 1)).toBe(true);
  });

  it('does not wait when the user never declined', () => {
    expect(isCoolingDown(undefined, 0)).toBe(false);
  });
});

describe('nextStep', () => {
  const tap = { trigger: 'tap', coolingDown: true } as const;
  const app = { trigger: 'app', coolingDown: false } as const;

  it('does nothing for a usable or unavailable permission', () => {
    for (const state of ['granted', 'limited', 'unavailable'] as const) {
      expect([nextStep(state, tap), nextStep(state, app)]).toEqual(['none', 'none']);
    }
  });

  it('goes to the system dialog after a tap, also in a cooldown', () => {
    expect(nextStep('undetermined', tap)).toBe('request');
    expect(nextStep('denied_can_ask', tap)).toBe('request');
    expect(nextStep('undetermined', { ...tap, alwaysExplain: true })).toBe('explain');
  });

  it('explains first when the app asks, and stays silent in a cooldown', () => {
    expect(nextStep('undetermined', app)).toBe('explain');
    expect(nextStep('undetermined', { ...app, coolingDown: true })).toBe('none');
  });

  it('offers the system settings for a blocked permission after a tap only', () => {
    expect(nextStep('blocked', tap)).toBe('open_settings');
    expect(nextStep('blocked', app)).toBe('none');
  });
});

describe('createQueue', () => {
  it('runs jobs in order, one at a time, and continues after a failure', async () => {
    const enqueue = createQueue();
    const log: string[] = [];
    const job =
      (name: string, fails = false) =>
      async () => {
        log.push(`${name} start`);
        await Promise.resolve();
        log.push(`${name} end`);
        if (fails) throw new Error(name);
        return name;
      };
    const results = await Promise.allSettled([
      enqueue(job('a')),
      enqueue(job('b', true)),
      enqueue(job('c')),
    ]);
    expect(log).toEqual(['a start', 'a end', 'b start', 'b end', 'c start', 'c end']);
    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
  });
});
