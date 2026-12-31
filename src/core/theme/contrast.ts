export type Rgb = readonly [number, number, number];
/** `light` = white text on a dark sky. */
export type Polarity = 'light' | 'dark';

export interface Contrast {
  polarity: Polarity;
  /** Opacity of the scrim that is drawn over the sky, behind the text. */
  scrimAlpha: number;
}

const WHITE: Rgb = [255, 255, 255];
const INK: Rgb = [11, 18, 32];
export const TEXT_RGB: Record<Polarity, Rgb> = { light: WHITE, dark: INK };
export const SCRIM_RGB: Record<Polarity, Rgb> = { light: INK, dark: WHITE };
export const WCAG_AA = 4.5;
/** Above AA, because clouds, stars and film grain make the sky up to 3% lighter or darker. */
const TARGET = 5;
const SCRIM_STEP = 0.02;

export function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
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

/** Lowest scrim alpha that gives the text enough contrast on each colour. */
function scrimAlphaFor(polarity: Polarity, colors: readonly Rgb[]): number {
  'worklet';
  const text = TEXT_RGB[polarity];
  const scrim = SCRIM_RGB[polarity];
  let alpha = 0;
  while (
    alpha < 1 &&
    colors.some((color) => contrastRatio(text, mixRgb(color, scrim, alpha)) < TARGET)
  ) {
    alpha += SCRIM_STEP;
  }
  return alpha;
}

/** Text polarity and scrim for any gradient. Runs for each frame of a scrub. */
export function contrastFor(colors: readonly Rgb[]): Contrast {
  'worklet';
  const light = scrimAlphaFor('light', colors);
  const dark = scrimAlphaFor('dark', colors);
  return light <= dark
    ? { polarity: 'light', scrimAlpha: light }
    : { polarity: 'dark', scrimAlpha: dark };
}

/** `#RRGGBB`, for native views outside React Native. */
export function toHex(rgb: Rgb): string {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

export function toCss(rgb: Rgb): string {
  'worklet';
  return `rgb(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])})`;
}
