import { sunEvents, sunStateAt } from '../sun';
import { formatLocalHour, formatLocalTime } from '../timezone';
import { dayAt, HOUR, NOON } from '../__fixtures__/weather';

const events = sunEvents([dayAt(1), dayAt(-1), dayAt(0)]);

describe('sunStateAt', () => {
  it('puts the sun at mid-arc at solar noon', () => {
    expect(sunStateAt(NOON, events, true)).toEqual({ phase: 'day', body: 'sun', progress: 0.5 });
  });

  it('reports twilight on each side of sunset', () => {
    expect(sunStateAt(NOON + 5.5 * HOUR, events, true)).toMatchObject({ phase: 'twilight', body: 'sun' });
    expect(sunStateAt(NOON + 6.5 * HOUR, events, false)).toMatchObject({ phase: 'twilight', body: 'moon' });
  });

  it('tracks the moon across midnight', () => {
    expect(sunStateAt(NOON + 12 * HOUR, events, false)).toEqual({ phase: 'night', body: 'moon', progress: 0.5 });
    expect(sunStateAt(NOON - 9 * HOUR, events, false)).toMatchObject({ phase: 'night', body: 'moon', progress: 0.75 });
  });

  it('falls back to the provider flag when no sunrise or sunset brackets now', () => {
    expect(sunStateAt(NOON, [], false)).toEqual({ phase: 'night', body: 'moon', progress: 0.5 });
  });
});

describe('city-local time', () => {
  const IST = 19_800;

  it('uses the city offset, not the device zone', () => {
    expect(formatLocalTime(NOON, IST, '12h')).toBe('5:30 PM');
    expect(formatLocalHour(NOON, -8 * 3600, '12h')).toBe('4 AM');
  });

  it('formats the 24-hour clock with leading zeros', () => {
    expect(formatLocalTime(NOON + 12 * HOUR + 5 * 60_000, 0, '24h')).toBe('00:05');
    expect(formatLocalHour(NOON, IST, '24h')).toBe('17:00');
  });

  it('formats midnight and noon as 12', () => {
    expect(formatLocalHour(NOON, 0, '12h')).toBe('12 PM');
    expect(formatLocalTime(NOON + 12 * HOUR + 5 * 60_000, 0, '12h')).toBe('12:05 AM');
  });
});
