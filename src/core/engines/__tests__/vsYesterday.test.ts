import { hourAt, snapshotWith } from '../__fixtures__/weather';
import { compareToYesterday } from '../vsYesterday';

describe('compareToYesterday', () => {
  it('reports temperature and large humidity change', () => {
    const snapshot = snapshotWith({ temperatureC: 20, humidityPct: 40 }, [
      hourAt(-25, { temperatureC: 10 }),
      hourAt(-24, { temperatureC: 23.2, humidityPct: 65 }),
    ]);
    expect(compareToYesterday(snapshot, 'c')).toEqual({
      temperature: { key: 'delta.cooler', count: 3 },
      humidity: 'delta.muchLessHumid',
    });
  });

  it('omits humidity when the change is small', () => {
    const snapshot = snapshotWith({ temperatureC: 22, humidityPct: 55 }, [
      hourAt(-24, { temperatureC: 20, humidityPct: 50 }),
    ]);
    expect(compareToYesterday(snapshot, 'c')).toEqual({
      temperature: { key: 'delta.warmer', count: 2 },
      humidity: null,
    });
  });

  it('reports no temperature change', () => {
    const snapshot = snapshotWith({ humidityPct: 62 }, [hourAt(-24, { humidityPct: 50 })]);
    expect(compareToYesterday(snapshot, 'c')).toEqual({
      temperature: { key: 'delta.same' },
      humidity: 'delta.moreHumid',
    });
  });

  it('reports the difference in Fahrenheit degrees, with no 32° offset', () => {
    const snapshot = snapshotWith({ temperatureC: 20 }, [hourAt(-24, { temperatureC: 25 })]);
    expect(compareToYesterday(snapshot, 'f')?.temperature).toEqual({
      key: 'delta.cooler',
      count: 9,
    });
  });

  it('returns null when yesterday has no matching hour', () => {
    expect(compareToYesterday(snapshotWith({}, [hourAt(-20)]), 'c')).toBeNull();
  });
});
