import type { WeatherPoint, WeatherSnapshot } from '@core/domain/weather';
import {
  contrastFor,
  mixRgb,
  showsCelestialBody,
  skyStops,
  type Contrast,
  type Rgb,
} from '@core/theme/atmosphere';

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
  frames: [SkyFrame, ...SkyFrame[]];
  events: SunEvent[];
  isDay: boolean;
}

export interface SkySample extends SkyFrame, Contrast {
  sun: SunState;
}

export function buildSkyTimeline(snapshot: WeatherSnapshot): SkyTimeline {
  const { current, hourly, daily } = snapshot;
  const events = sunEvents(daily);
  const later = hourly.filter((point) => point.time > current.time).slice(0, SCRUB_HOURS);

  const toFrame = (point: WeatherPoint): SkyFrame => {
    const { phase } = sunStateAt(point.time, events, current.isDay);
    const [top, bottom] = skyStops(point.condition, phase);
    return {
      time: point.time,
      temperatureC: point.temperatureC,
      top,
      bottom,
      bodyOpacity: showsCelestialBody(point.condition) ? 1 : 0,
    };
  };

  return { events, isDay: current.isDay, frames: [toFrame(current), ...later.map(toFrame)] };
}

/** `index` is a position in `frames`. A fraction blends two adjacent frames. */
export function sampleSky(timeline: SkyTimeline, index: number): SkySample {
  'worklet';
  const { frames } = timeline;
  const position = Math.min(Math.max(index, 0), frames.length - 1);
  const from = frames[Math.floor(position)] ?? frames[0];
  const to = frames[Math.floor(position) + 1] ?? from;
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
