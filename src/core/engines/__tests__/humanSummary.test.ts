import { HOUR, hourAt, NOON, snapshotWith } from '../__fixtures__/weather';
import { buildHumanSummary } from '../humanSummary';

describe('buildHumanSummary', () => {
  it('describes calm weather as pleasant, with keys and no text', () => {
    expect(buildHumanSummary(snapshotWith())).toEqual({
      priority: 'pleasant',
      key: 'summary.calm',
      feel: 'feel.mild',
      sky: 'sky.clear',
    });
  });

  it('returns the raw time of approaching rain', () => {
    const snapshot = snapshotWith({ temperatureC: 27, apparentC: 27 }, [
      hourAt(1),
      hourAt(2, { precipProbabilityPct: 70 }),
    ]);
    expect(buildHumanSummary(snapshot)).toEqual({
      priority: 'rain',
      key: 'summary.rainSoon',
      feel: 'feel.warm',
      sky: 'sky.clear',
      time: NOON + 2 * HOUR,
    });
  });

  it('ignores rain outside the look-ahead window', () => {
    const snapshot = snapshotWith({}, [
      hourAt(-1, { condition: 'rain' }),
      hourAt(7, { condition: 'rain' }),
    ]);
    expect(buildHumanSummary(snapshot).priority).toBe('pleasant');
  });

  it('ranks severe above rain, heat and wind', () => {
    const snapshot = snapshotWith({ condition: 'rain', apparentC: 38, uvIndex: 10, windKph: 40 }, [
      hourAt(1, { condition: 'thunderstorm' }),
    ]);
    expect(buildHumanSummary(snapshot)).toEqual({
      priority: 'severe',
      key: 'summary.thunderstormAt',
      time: NOON + HOUR,
    });
  });

  it('ranks rain above heat and wind', () => {
    const summary = buildHumanSummary(
      snapshotWith({ condition: 'rain', apparentC: 38, windKph: 40 }),
    );
    expect(summary).toEqual({
      priority: 'rain',
      key: 'summary.rainNow',
      feel: 'feel.hot',
      sky: 'sky.rain',
    });
  });

  it('ranks heat and UV above wind', () => {
    expect(buildHumanSummary(snapshotWith({ apparentC: 38, windKph: 40 }))).toEqual({
      priority: 'heat',
      key: 'summary.veryHot',
    });
    expect(buildHumanSummary(snapshotWith({ uvIndex: 9, windKph: 40 })).key).toBe('summary.uvHigh');
  });

  it('ranks wind above pleasant', () => {
    expect(buildHumanSummary(snapshotWith({ windKph: 35 }))).toEqual({
      priority: 'wind',
      key: 'summary.windy',
      feel: 'feel.mild',
    });
    expect(buildHumanSummary(snapshotWith({ windKph: 22 })).key).toBe('summary.breezy');
  });
});
