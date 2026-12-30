import type { WeatherSnapshot } from '@/core/domain/weather';
import {
  contrastFor,
  mixRgb,
  showsCelestialBody,
  skyStops,
  type Contrast,
  type Rgb,
} from '@/core/theme/atmosphere';

import { sunEvents, sunStateAt, type SunEvent, type SunState } from './sun';

const SCRUB_HOURS = 24;

interface SkyFrame {
  time: number;
  temperatureC: number;
  top: Rgb;
  bottom: Rgb;
  bodyOpacity: number;
}

export interface SkyTimeline {
  /** Frame 0 is now. Each later frame is one forecast hour. */
  frames: SkyFrame[];
  events: SunEvent[];
  isDay: boolean;
}

export interface SkySample extends SkyFrame, Contrast {
  sun: SunState;
}

export function buildSkyTimeline(snapshot: WeatherSnapshot): SkyTimeline {
  const { current, hourly, daily } = snapshot;
  const events = sunEvents(daily);
  const points = [current, ...hourly.filter((point) => point.time > current.time).slice(0, SCRUB_HOURS)];

  return {
    events,
    isDay: current.isDay,
    frames: points.map((point) => {
      const [top, bottom] = skyStops(point.condition, sunStateAt(point.time, events, current.isDay).phase);
      return {
        time: point.time,
        temperatureC: point.temperatureC,
        top,
        bottom,
        bodyOpacity: showsCelestialBody(point.condition) ? 1 : 0,
      };
    }),
  };
}

/** `index` is a position in `frames`. A fraction blends two adjacent frames. */
export function sampleSky(timeline: SkyTimeline, index: number): SkySample {
  'worklet';
  const { frames } = timeline;
  const last = frames.length - 1;
  const position = Math.min(Math.max(index, 0), last);
  const from = frames[Math.floor(position)];
  const to = frames[Math.min(Math.floor(position) + 1, last)];
  const amount = position - Math.floor(position);
  const lerp = (a: number, b: number) => a + (b - a) * amount;

  const time = lerp(from.time, to.time);
  const top = mixRgb(from.top, to.top, amount);
  const bottom = mixRgb(from.bottom, to.bottom, amount);
  const sun = sunStateAt(time, timeline.events, timeline.isDay);
  // The body fades at the horizon, so the change from sun to moon has no jump.
  const horizonFade = Math.min(1, 4 * Math.sin(Math.PI * sun.progress));

  return {
    time,
    temperatureC: lerp(from.temperatureC, to.temperatureC),
    top,
    bottom,
    bodyOpacity: lerp(from.bodyOpacity, to.bodyOpacity) * horizonFade,
    sun,
    ...contrastFor(top, bottom),
  };
}
