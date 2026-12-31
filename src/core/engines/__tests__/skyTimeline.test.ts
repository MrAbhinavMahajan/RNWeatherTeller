import type { WeatherSnapshot } from '@core/domain/weather';
import {
  contrastRatio,
  mixRgb,
  SCRIM_RGB,
  skyStops,
  TEXT_RGB,
  WCAG_AA,
} from '@core/theme/atmosphere';

import { dayAt, HOUR, hourAt, NOON, snapshotWith } from '../__fixtures__/weather';
import { buildSkyTimeline, sampleSky } from '../skyTimeline';

/** Clear noon, snow at +2 h, then clear again. 30 forecast hours, plus past hours. */
const snapshot: WeatherSnapshot = {
  ...snapshotWith({ temperatureC: 20 }, [
    hourAt(-2),
    hourAt(0),
    hourAt(1, { temperatureC: 24 }),
    hourAt(2, { condition: 'snow' }),
    ...Array.from({ length: 28 }, (_, i) => hourAt(i + 3)),
  ]),
  daily: [dayAt(-1), dayAt(0), dayAt(1)],
};
const timeline = buildSkyTimeline(snapshot);

describe('buildSkyTimeline', () => {
  it('starts at now and holds the next 24 forecast hours', () => {
    expect(timeline.frames).toHaveLength(25);
    expect(timeline.frames[0].time).toBe(NOON);
    expect(timeline.frames[1]?.time).toBe(NOON + HOUR);
    expect(timeline.frames[24]?.time).toBe(NOON + 24 * HOUR);
  });
});

describe('sampleSky', () => {
  it('returns the current conditions at index 0', () => {
    const [top, bottom] = skyStops('clear', 'day');
    expect(sampleSky(timeline, 0)).toMatchObject({
      time: NOON,
      temperatureC: 20,
      top,
      bottom,
      bodyOpacity: 1,
      sun: { phase: 'day', body: 'sun', progress: 0.5 },
    });
  });

  it('blends time, temperature and colour between two hours', () => {
    const sample = sampleSky(timeline, 0.5);
    expect(sample.time).toBe(NOON + 0.5 * HOUR);
    expect(sample.temperatureC).toBe(22);

    const [clearTop] = skyStops('clear', 'day');
    const [snowTop] = skyStops('snow', 'day');
    expect(sampleSky(timeline, 1.5).top).toEqual(mixRgb(clearTop, snowTop, 0.5));
    expect(sampleSky(timeline, 1.5).bodyOpacity).toBeCloseTo(0.5);
  });

  it('clamps an index outside the timeline', () => {
    expect(sampleSky(timeline, -3)).toEqual(sampleSky(timeline, 0));
    expect(sampleSky(timeline, 99)).toEqual(sampleSky(timeline, 24));
  });

  it('fades the body out at the horizon and shows the moon after sunset', () => {
    expect(sampleSky(timeline, 6).bodyOpacity).toBeCloseTo(0);
    expect(sampleSky(timeline, 12)).toMatchObject({
      bodyOpacity: 1,
      sun: { phase: 'night', body: 'moon' },
    });
  });

  it('keeps text at WCAG AA at every scrub position', () => {
    for (let index = 0; index <= 24; index += 0.05) {
      const { top, bottom, polarity, scrimAlpha } = sampleSky(timeline, index);
      for (const stop of [top, bottom]) {
        const backdrop = mixRgb(stop, SCRIM_RGB[polarity], scrimAlpha);
        expect(contrastRatio(TEXT_RGB[polarity], backdrop)).toBeGreaterThanOrEqual(WCAG_AA);
      }
    }
  });
});
