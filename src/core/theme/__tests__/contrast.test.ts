import type { SkyLight } from '../atmosphere';
import { skyColors, WEATHER_MIX } from '../atmosphere';
import {
  contrastFor,
  contrastRatio,
  mixRgb,
  parseHex,
  SCRIM_RGB,
  TEXT_RGB,
  WCAG_AA,
  type Rgb,
} from '../contrast';

const LIGHTS: Record<string, SkyLight> = {
  day: { daylight: 1, dawn: 0, golden: 0 },
  dawn: { daylight: 0.6, dawn: 1, golden: 0 },
  golden: { daylight: 0.8, dawn: 0, golden: 1 },
  dusk: { daylight: 0.4, dawn: 0, golden: 0.5 },
  night: { daylight: 0, dawn: 0, golden: 0 },
};
const WEATHERS = Object.entries(WEATHER_MIX);
/** Cloud, stars and film grain change the sky by about this much. */
const EFFECTS = 0.03;

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21);
    expect(contrastRatio(parseHex('#777777'), [255, 255, 255])).toBeCloseTo(4.48, 2);
  });
});

describe('contrastFor', () => {
  it.each(
    WEATHERS.flatMap(([name, weather]) =>
      Object.entries(LIGHTS).map(([light, value]) => [name, light, weather, value] as const),
    ),
  )(
    'keeps text at WCAG AA for %s at %s, with room for effects',
    (_name, _light, weather, light) => {
      const colors = skyColors(light, weather);
      const { polarity, scrimAlpha } = contrastFor(colors);
      const towardText = TEXT_RGB[polarity];
      for (const color of colors) {
        const worst = mixRgb(color, towardText, EFFECTS);
        const backdrop: Rgb = mixRgb(worst, SCRIM_RGB[polarity], scrimAlpha);
        expect(contrastRatio(towardText, backdrop)).toBeGreaterThanOrEqual(WCAG_AA);
      }
      expect(scrimAlpha).toBeLessThanOrEqual(0.5);
    },
  );

  it('uses dark text on bright skies and light text on dark skies', () => {
    const polarityOf = (light: string, weather: keyof typeof WEATHER_MIX) =>
      contrastFor(
        skyColors(LIGHTS[light] ?? { daylight: 1, dawn: 0, golden: 0 }, WEATHER_MIX[weather]),
      ).polarity;
    expect([polarityOf('day', 'overcast'), polarityOf('day', 'snow')]).toEqual(['dark', 'dark']);
    expect([polarityOf('night', 'overcast'), polarityOf('night', 'snow')]).toEqual([
      'light',
      'light',
    ]);
    expect([polarityOf('day', 'thunderstorm'), polarityOf('golden', 'clear')]).toEqual([
      'light',
      'light',
    ]);
  });
});
