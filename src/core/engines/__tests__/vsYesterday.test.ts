import { compareToYesterday } from '../vsYesterday';
import { hourAt, snapshotWith } from '../__fixtures__/weather';

describe('compareToYesterday', () => {
  it('reports temperature and large humidity change', () => {
    const snapshot = snapshotWith({ temperatureC: 20, humidityPct: 40 }, [
      hourAt(-25, { temperatureC: 10 }),
      hourAt(-24, { temperatureC: 23.2, humidityPct: 65 }),
    ]);
    expect(compareToYesterday(snapshot, 'C')).toBe('3° cooler, much less humid');
  });

  it('omits humidity when the change is small', () => {
    const snapshot = snapshotWith({ temperatureC: 22, humidityPct: 55 }, [
      hourAt(-24, { temperatureC: 20, humidityPct: 50 }),
    ]);
    expect(compareToYesterday(snapshot, 'C')).toBe('2° warmer');
  });

  it('reports no change', () => {
    const snapshot = snapshotWith({ humidityPct: 62 }, [hourAt(-24, { humidityPct: 50 })]);
    expect(compareToYesterday(snapshot, 'C')).toBe('Same as yesterday, more humid');
  });

  it('reports the difference in Fahrenheit degrees', () => {
    const snapshot = snapshotWith({ temperatureC: 20 }, [hourAt(-24, { temperatureC: 25 })]);
    expect(compareToYesterday(snapshot, 'F')).toBe('9° cooler');
  });

  it('returns null when yesterday has no matching hour', () => {
    expect(compareToYesterday(snapshotWith({}, [hourAt(-20)]), 'C')).toBeNull();
  });
});
