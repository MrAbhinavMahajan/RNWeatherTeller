import type { ConditionKind } from '@core/domain/weather';

import { mixRgb, parseHex, type Rgb } from './contrast';

export const SKY_SCENES = [
  'dawn',
  'clearDay',
  'goldenHour',
  'overcast',
  'rain',
  'storm',
  'night',
  'snow',
] as const;
export type SkyScene = (typeof SKY_SCENES)[number];

/** From the top of the screen to the horizon. */
export type SkyStops = readonly [Rgb, Rgb, Rgb, Rgb, Rgb];

const stops = (a: string, b: string, c: string, d: string, e: string): SkyStops => [
  parseHex(a),
  parseHex(b),
  parseHex(c),
  parseHex(d),
  parseHex(e),
];

/** The weather scenes show daylight colours. `skyColors` darkens them at night. */
const PALETTE: Record<SkyScene, SkyStops> = {
  dawn: stops('#141D40', '#30376A', '#644F80', '#94596E', '#AE6A5C'),
  clearDay: stops('#1F6FCB', '#3C88DB', '#61A3E6', '#8ABDEE', '#B2D6F5'),
  goldenHour: stops('#141B40', '#363562', '#71405C', '#A85540', '#B8682F'),
  overcast: stops('#A3AFBA', '#B4BEC7', '#C5CDD4', '#D5DBE0', '#E2E6E9'),
  rain: stops('#465563', '#566674', '#677785', '#788896', '#8797A4'),
  storm: stops('#20252F', '#2B313D', '#383F4C', '#474E5B', '#565C68'),
  night: stops('#050817', '#0A1029', '#111A3B', '#1A264C', '#25325B'),
  snow: stops('#BBCAD9', '#C9D5E1', '#D7E0E9', '#E4EAF0', '#EFF3F6'),
};
const WEATHER_AT_NIGHT = parseHex('#0B0F18');
const NIGHT_DARKENING = 0.8;
const PARTLY_CLOUDY_GREY = 0.28;

/** How much of the sky each kind of weather covers. The first four add up to 1 or less. */
export interface WeatherMix {
  overcast: number;
  rain: number;
  storm: number;
  snow: number;
  /** Broken cloud that does not hide the sky. */
  clouds: number;
}

const CLEAR: WeatherMix = { overcast: 0, rain: 0, storm: 0, snow: 0, clouds: 0 };

export const WEATHER_MIX: Record<ConditionKind, WeatherMix> = {
  clear: CLEAR,
  partlyCloudy: { ...CLEAR, clouds: 1 },
  overcast: { ...CLEAR, overcast: 1, clouds: 0.6 },
  fog: { ...CLEAR, overcast: 1 },
  drizzle: { ...CLEAR, overcast: 0.4, rain: 0.6, clouds: 0.6 },
  rain: { ...CLEAR, rain: 1, clouds: 0.8 },
  snow: { ...CLEAR, snow: 1, clouds: 0.4 },
  thunderstorm: { ...CLEAR, storm: 1, clouds: 1 },
};

export function mixWeather(from: WeatherMix, to: WeatherMix, amount: number): WeatherMix {
  'worklet';
  const lerp = (a: number, b: number) => a + (b - a) * amount;
  return {
    overcast: lerp(from.overcast, to.overcast),
    rain: lerp(from.rain, to.rain),
    storm: lerp(from.storm, to.storm),
    snow: lerp(from.snow, to.snow),
    clouds: lerp(from.clouds, to.clouds),
  };
}

/** Light from the position of the sun. Each value is 0 to 1. */
export interface SkyLight {
  daylight: number;
  dawn: number;
  golden: number;
}

/** The sky for any light and weather. It is continuous, so a scrub never jumps. */
export function skyColors(light: SkyLight, weather: WeatherMix): SkyStops {
  'worklet';
  const darkness = NIGHT_DARKENING * (1 - light.daylight);
  const covered = weather.overcast + weather.rain + weather.storm + weather.snow;
  // Broken cloud takes the colour of a low sun, so it adds no grey then.
  const highSun = 1 - Math.max(light.dawn, light.golden);
  const broken = PARTLY_CLOUDY_GREY * weather.clouds * (1 - covered) * highSun;

  const colorAt = (index: 0 | 1 | 2 | 3 | 4): Rgb => {
    const cloudy = (scene: SkyScene) => mixRgb(PALETTE[scene][index], WEATHER_AT_NIGHT, darkness);

    let clear = mixRgb(PALETTE.night[index], PALETTE.clearDay[index], light.daylight);
    clear = mixRgb(clear, PALETTE.dawn[index], light.dawn);
    clear = mixRgb(clear, PALETTE.goldenHour[index], light.golden);
    clear = mixRgb(clear, cloudy('overcast'), broken);

    const [o, r, st, sn] = [
      cloudy('overcast'),
      cloudy('rain'),
      cloudy('storm'),
      cloudy('snow'),
    ] as const;
    const channel = (i: 0 | 1 | 2) =>
      clear[i] * (1 - covered) +
      o[i] * weather.overcast +
      r[i] * weather.rain +
      st[i] * weather.storm +
      sn[i] * weather.snow;
    return [channel(0), channel(1), channel(2)];
  };

  return [colorAt(0), colorAt(1), colorAt(2), colorAt(3), colorAt(4)];
}
