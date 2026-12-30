import { buildHumanSummary } from '../humanSummary';
import { hourAt, snapshotWith } from '../__fixtures__/weather';

describe('buildHumanSummary', () => {
  it('describes calm weather as pleasant', () => {
    expect(buildHumanSummary(snapshotWith(), '12h')).toEqual({ priority: 'pleasant', text: 'Mild & clear.' });
  });

  it('names the city-local hour when rain approaches', () => {
    const snapshot = snapshotWith({ temperatureC: 27, apparentC: 27 }, [
      hourAt(1),
      hourAt(2, { precipProbabilityPct: 70 }),
    ]);
    // 14:00 UTC is 4 PM at UTC+2.
    expect(buildHumanSummary(snapshot, '12h')).toEqual({
      priority: 'rain',
      text: 'Warm & clear. Rain likely around 4 PM—grab a light shell.',
    });
  });

  it('uses the 24-hour clock when that is the preference', () => {
    const snapshot = snapshotWith({}, [hourAt(2, { precipProbabilityPct: 70 })]);
    expect(buildHumanSummary(snapshot, '24h').text).toBe('Mild & clear. Rain likely around 16:00—grab a light shell.');
  });

  it('ignores rain outside the look-ahead window', () => {
    const snapshot = snapshotWith({}, [hourAt(-1, { condition: 'rain' }), hourAt(7, { condition: 'rain' })]);
    expect(buildHumanSummary(snapshot, '12h').priority).toBe('pleasant');
  });

  it('ranks severe above rain, heat and wind', () => {
    const snapshot = snapshotWith({ condition: 'rain', apparentC: 38, uvIndex: 10, windKph: 40 }, [
      hourAt(1, { condition: 'thunderstorm' }),
    ]);
    expect(buildHumanSummary(snapshot, '12h')).toEqual({
      priority: 'severe',
      text: 'Thunderstorm around 3 PM. Plan to be indoors.',
    });
  });

  it('ranks rain above heat and wind', () => {
    const summary = buildHumanSummary(snapshotWith({ condition: 'rain', apparentC: 38, windKph: 40 }), '12h');
    expect(summary).toEqual({ priority: 'rain', text: 'Hot & rainy. Take an umbrella.' });
  });

  it('ranks heat and UV above wind', () => {
    expect(buildHumanSummary(snapshotWith({ apparentC: 38, windKph: 40 }), '12h').priority).toBe('heat');
    expect(buildHumanSummary(snapshotWith({ uvIndex: 9, windKph: 40 }), '12h').text).toBe(
      'Mild & clear. UV is very high—use sunscreen.',
    );
  });

  it('ranks wind above pleasant', () => {
    expect(buildHumanSummary(snapshotWith({ windKph: 35 }), '12h')).toEqual({
      priority: 'wind',
      text: 'Mild & windy. A wind layer helps.',
    });
    expect(buildHumanSummary(snapshotWith({ windKph: 22 }), '12h').text).toBe('Mild & breezy.');
  });
});
