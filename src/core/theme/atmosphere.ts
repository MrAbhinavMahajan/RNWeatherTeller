import type { ConditionKind } from '@core/domain/weather';
import type { SkyPhase } from '@core/engines/sun';

export type Rgb = readonly [number, number, number];
/** `light` = white text on a dark sky. */
export type Polarity = 'light' | 'dark';

export interface Contrast {
  polarity: Polarity;
  /** Opacity of the scrim that is drawn over the sky, behind the text. */
  scrimAlpha: number;
}

type SkyMood = 'clear' | 'cloudy' | 'overcast' | 'rain' | 'snow' | 'storm';

const MOOD: Record<ConditionKind, SkyMood> = {
  clear: 'clear',
  partlyCloudy: 'cloudy',
  overcast: 'overcast',
  fog: 'overcast',
  drizzle: 'rain',
  rain: 'rain',
  snow: 'snow',
  thunderstorm: 'storm',
};

const PALETTE: Record<SkyMood, Record<SkyPhase, readonly [string, string]>> = {
  clear: {
    day: ['#2F7FD8', '#8EC5F4'],
    twilight: ['#35406B', '#F2A56B'],
    night: ['#070B1E', '#1B2A4E'],
  },
  cloudy: {
    day: ['#5B8FC4', '#B9D3EA'],
    twilight: ['#4A4F73', '#D9A083'],
    night: ['#0D1226', '#2A3350'],
  },
  overcast: {
    day: ['#AEB8C2', '#E3E7EA'],
    twilight: ['#6B6F7E', '#B8A9A3'],
    night: ['#15181F', '#333944'],
  },
  rain: {
    day: ['#5C6B7A', '#93A1AD'],
    twilight: ['#474C5C', '#7E7F8C'],
    night: ['#0E1218', '#2A323D'],
  },
  snow: {
    day: ['#C9D6E2', '#F2F5F8'],
    twilight: ['#7C86A0', '#D8CFD6'],
    night: ['#1A2030', '#4A546B'],
  },
  storm: {
    day: ['#2E3440', '#5A6270'],
    twilight: ['#262A38', '#55505E'],
    night: ['#07090E', '#1E222C'],
  },
};

const WHITE: Rgb = [255, 255, 255];
const INK: Rgb = [11, 18, 32];
export const TEXT_RGB: Record<Polarity, Rgb> = { light: WHITE, dark: INK };
export const SCRIM_RGB: Record<Polarity, Rgb> = { light: INK, dark: WHITE };
export const WCAG_AA = 4.5;
const SCRIM_STEP = 0.02;

export function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Top and bottom gradient stops. */
export function skyStops(condition: ConditionKind, phase: SkyPhase): readonly [Rgb, Rgb] {
  const [top, bottom] = PALETTE[MOOD[condition]][phase];
  return [parseHex(top), parseHex(bottom)];
}

export function showsCelestialBody(condition: ConditionKind): boolean {
  const mood = MOOD[condition];
  return mood === 'clear' || mood === 'cloudy';
}

function channelLuminance(channel: number): number {
  'worklet';
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb: Rgb): number {
  'worklet';
  return (
    0.2126 * channelLuminance(rgb[0]) +
    0.7152 * channelLuminance(rgb[1]) +
    0.0722 * channelLuminance(rgb[2])
  );
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  'worklet';
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Linear mix: `amount` 0 gives `from`, 1 gives `to`. */
export function mixRgb(from: Rgb, to: Rgb, amount: number): Rgb {
  'worklet';
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

/** Lowest scrim alpha that gives the text AA contrast on each stop. */
function scrimAlphaFor(polarity: Polarity, top: Rgb, bottom: Rgb): number {
  'worklet';
  const text = TEXT_RGB[polarity];
  const scrim = SCRIM_RGB[polarity];
  let alpha = 0;
  while (
    contrastRatio(text, mixRgb(top, scrim, alpha)) < WCAG_AA ||
    contrastRatio(text, mixRgb(bottom, scrim, alpha)) < WCAG_AA
  ) {
    alpha += SCRIM_STEP;
  }
  return alpha;
}

/** Text polarity and scrim for any gradient. Runs for each frame of a scrub. */
export function contrastFor(top: Rgb, bottom: Rgb): Contrast {
  'worklet';
  const light = scrimAlphaFor('light', top, bottom);
  const dark = scrimAlphaFor('dark', top, bottom);
  return light <= dark
    ? { polarity: 'light', scrimAlpha: light }
    : { polarity: 'dark', scrimAlpha: dark };
}
