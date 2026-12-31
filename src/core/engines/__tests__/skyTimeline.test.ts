import type { WeatherSnapshot } from '@core/domain/weather';
import { SKY_SCENES, skyColors, WEATHER_MIX } from '@core/theme/atmosphere';
import { contrastRatio, mixRgb, SCRIM_RGB, TEXT_RGB, WCAG_AA } from '@core/theme/contrast';

import { dayAt, HOUR, hourAt, NOON, snapshotWith } from '../__fixtures__/weather';
import { buildSkyTimeline, sampleScene, sampleSky } from '../skyTimeline';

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
const DAY = { daylight: 1, dawn: 0, golden: 0 };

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
    expect(sampleSky(timeline, 0)).toMatchObject({
      time: NOON,
      temperatureC: 20,
      stops: skyColors(DAY, WEATHER_MIX.clear),
      bodyOpacity: 1,
      stars: 0,
      sun: { body: 'sun', progress: 0.5 },
    });
  });

  it('blends time, temperature, weather and colour between two hours', () => {
    const sample = sampleSky(timeline, 0.5);
    expect(sample.time).toBe(NOON + 0.5 * HOUR);
    expect(sample.temperatureC).toBe(22);

    const half = sampleSky(timeline, 1.5);
    const [clear] = skyColors(DAY, WEATHER_MIX.clear);
    const [snow] = skyColors(DAY, WEATHER_MIX.snow);
    expect(half.weather.snow).toBe(0.5);
    half.stops[0].forEach((channel, i) =>
      expect(Math.abs(channel - (mixRgb(clear, snow, 0.5)[i] ?? 0))).toBeLessThan(4),
    );
    expect(half.bodyOpacity).toBeCloseTo(0.5);
  });

  it('clamps an index outside the timeline', () => {
    expect(sampleSky(timeline, -3)).toEqual(sampleSky(timeline, 0));
    expect(sampleSky(timeline, 99)).toEqual(sampleSky(timeline, 24));
  });

  it('fades the body out at the horizon, then shows the moon and stars', () => {
    expect(sampleSky(timeline, 6).bodyOpacity).toBeCloseTo(0);
    expect(sampleSky(timeline, 12)).toMatchObject({
      bodyOpacity: 1,
      stars: 1,
      sun: { body: 'moon' },
    });
  });

  it('keeps text at WCAG AA at every scrub position', () => {
    for (let index = 0; index <= 24; index += 0.05) {
      const { stops, polarity, scrimAlpha } = sampleSky(timeline, index);
      for (const stop of stops) {
        const backdrop = mixRgb(stop, SCRIM_RGB[polarity], scrimAlpha);
        expect(contrastRatio(TEXT_RGB[polarity], backdrop)).toBeGreaterThanOrEqual(WCAG_AA);
      }
    }
  });
});

describe('sampleScene', () => {
  it('gives each scene its own sky and keeps the real time and temperature', () => {
    const skies = SKY_SCENES.map((scene) => sampleScene(scene, { time: 7, temperatureC: 3 }));
    expect(new Set(skies.map((sky) => String(sky.stops))).size).toBe(8);
    expect(skies.every((sky) => sky.time === 7 && sky.temperatureC === 3)).toBe(true);
  });
});
