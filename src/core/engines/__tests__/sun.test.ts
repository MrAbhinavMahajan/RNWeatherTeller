import { dayAt, HOUR, NOON } from '../__fixtures__/weather';
import { digitOffset } from '../odometer';
import { sunEvents, sunStateAt } from '../sun';

const events = sunEvents([dayAt(1), dayAt(-1), dayAt(0)]);
const at = (hours: number) => sunStateAt(NOON + hours * HOUR, events, true);

describe('sunStateAt', () => {
  it('puts the sun at mid-arc in full daylight at solar noon', () => {
    expect(at(0)).toEqual({ body: 'sun', progress: 0.5, daylight: 1, dawn: 0, golden: 0 });
  });

  it('tracks the moon across midnight', () => {
    expect(at(12)).toEqual({ body: 'moon', progress: 0.5, daylight: 0, dawn: 0, golden: 0 });
    expect(at(-9)).toMatchObject({ body: 'moon', progress: 0.75 });
  });

  it('shows dawn at sunrise and the golden hour before sunset', () => {
    expect(at(-6).dawn).toBeGreaterThan(0.9);
    expect(at(-6).golden).toBe(0);
    expect(at(5.75).golden).toBeCloseTo(1);
    expect(at(5.75).dawn).toBe(0);
  });

  it('changes light smoothly across a day, with no jump', () => {
    const step = 1 / 60;
    for (let hours = -11; hours < 11; hours += step) {
      const [a, b] = [at(hours), at(hours + step)];
      for (const key of ['daylight', 'dawn', 'golden'] as const) {
        expect(Math.abs(a[key] - b[key])).toBeLessThan(0.03);
      }
    }
  });

  it('falls back to the provider flag when no sunrise or sunset brackets now', () => {
    expect(sunStateAt(NOON, [], false)).toMatchObject({ body: 'moon', daylight: 0 });
    expect(sunStateAt(NOON, [], true)).toMatchObject({ body: 'sun', daylight: 1 });
  });
});

describe('digitOffset', () => {
  it('puts the current digit in the window, with its neighbours above and below', () => {
    expect([8, 9, 0].map((digit) => digitOffset(digit, 29))).toEqual([-1, 0, 1]);
  });

  it('rolls 9 to 0 in one step', () => {
    expect(digitOffset(9, 29.5)).toBe(-0.5);
    expect(digitOffset(0, 29.5)).toBe(0.5);
    expect(digitOffset(0, 30)).toBe(0);
  });
});
