import type { WeatherPoint, WeatherSnapshot } from '@core/domain/weather';
import {
  mixWeather,
  skyColors,
  WEATHER_MIX,
  type SkyScene,
  type SkyStops,
  type WeatherMix,
} from '@core/theme/atmosphere';
import { contrastFor, type Contrast } from '@core/theme/contrast';

import { sunEvents, sunStateAt, type SunEvent, type SunState } from './sun';

const SCRUB_HOURS = 24;

interface Moment {
  time: number;
  temperatureC: number;
}

interface SkyFrame extends Moment {
  weather: WeatherMix;
}

export interface SkyTimeline {
  /** Frame 0 is now. Each later frame is one forecast hour. */
  frames: [SkyFrame, ...SkyFrame[]];
  events: SunEvent[];
  isDay: boolean;
}

export interface SkySample extends Moment, Contrast {
  stops: SkyStops;
  sun: SunState;
  weather: WeatherMix;
  bodyOpacity: number;
  stars: number;
}

export function buildSkyTimeline(snapshot: WeatherSnapshot): SkyTimeline {
  const { current, hourly, daily } = snapshot;
  const later = hourly.filter((point) => point.time > current.time).slice(0, SCRUB_HOURS);
  const toFrame = ({ time, temperatureC, condition }: WeatherPoint): SkyFrame => ({
    time,
    temperatureC,
    weather: WEATHER_MIX[condition],
  });

  return {
    events: sunEvents(daily),
    isDay: current.isDay,
    frames: [toFrame(current), ...later.map(toFrame)],
  };
}

function composeSky(moment: Moment, sun: SunState, weather: WeatherMix): SkySample {
  'worklet';
  const stops = skyColors(sun, weather);
  const open = 1 - (weather.overcast + weather.rain + weather.storm + weather.snow);
  // The body fades at the horizon, so the change from sun to moon has no jump.
  const horizonFade = Math.min(1, 4 * Math.sin(Math.PI * sun.progress));

  return {
    time: moment.time,
    temperatureC: moment.temperatureC,
    stops,
    sun,
    weather,
    bodyOpacity: open * horizonFade,
    stars: open * (1 - sun.daylight) ** 2 * (1 - 0.6 * weather.clouds),
    ...contrastFor(stops),
  };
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
  return composeSky(
    { time, temperatureC: lerp(from.temperatureC, to.temperatureC) },
    sunStateAt(time, timeline.events, timeline.isDay),
    mixWeather(from.weather, to.weather, amount),
  );
}

const DAY: SunState = { body: 'sun', progress: 0.5, daylight: 1, dawn: 0, golden: 0 };
const NIGHT: SunState = { ...DAY, body: 'moon', daylight: 0 };

const SCENE_SKY: Record<SkyScene, { sun: SunState; weather: WeatherMix }> = {
  dawn: { sun: { ...DAY, progress: 0.1, dawn: 1 }, weather: WEATHER_MIX.clear },
  clearDay: { sun: DAY, weather: WEATHER_MIX.clear },
  goldenHour: { sun: { ...DAY, progress: 0.93, golden: 1 }, weather: WEATHER_MIX.partlyCloudy },
  overcast: { sun: DAY, weather: WEATHER_MIX.overcast },
  rain: { sun: DAY, weather: WEATHER_MIX.rain },
  storm: { sun: DAY, weather: WEATHER_MIX.thunderstorm },
  night: { sun: NIGHT, weather: WEATHER_MIX.clear },
  snow: { sun: DAY, weather: WEATHER_MIX.snow },
};

/** The sky of a scene, with the time and temperature of `moment`. For the weather simulator. */
export function sampleScene(scene: SkyScene, moment: Moment): SkySample {
  'worklet';
  const { sun, weather } = SCENE_SKY[scene];
  return composeSky(moment, sun, weather);
}
