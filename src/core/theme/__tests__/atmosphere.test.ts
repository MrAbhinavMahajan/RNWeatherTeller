import type { ConditionKind } from '@core/domain/weather';
import type { SkyPhase } from '@core/engines/sun';

import {
  contrastFor,
  contrastRatio,
  mixRgb,
  parseHex,
  SCRIM_RGB,
  skyStops,
  TEXT_RGB,
  WCAG_AA,
} from '../atmosphere';

const CONDITIONS: ConditionKind[] = [
  'clear',
  'partlyCloudy',
  'overcast',
  'fog',
  'drizzle',
  'rain',
  'snow',
  'thunderstorm',
];
const PHASES: SkyPhase[] = ['day', 'twilight', 'night'];

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21);
    expect(contrastRatio(parseHex('#777777'), [255, 255, 255])).toBeCloseTo(4.48, 2);
  });
});

describe('contrastFor', () => {
  it.each(CONDITIONS.flatMap((condition) => PHASES.map((phase) => [condition, phase] as const)))(
    'keeps text at WCAG AA for %s at %s',
    (condition, phase) => {
      const stops = skyStops(condition, phase);
      const { polarity, scrimAlpha } = contrastFor(...stops);
      for (const stop of stops) {
        const backdrop = mixRgb(stop, SCRIM_RGB[polarity], scrimAlpha);
        expect(contrastRatio(TEXT_RGB[polarity], backdrop)).toBeGreaterThanOrEqual(WCAG_AA);
      }
      expect(scrimAlpha).toBeLessThanOrEqual(0.5);
    },
  );

  it('uses dark text on bright skies and light text on dark skies', () => {
    expect(contrastFor(...skyStops('overcast', 'day')).polarity).toBe('dark');
    expect(contrastFor(...skyStops('snow', 'day')).polarity).toBe('dark');
    expect(contrastFor(...skyStops('thunderstorm', 'day')).polarity).toBe('light');
    expect(contrastFor(...skyStops('clear', 'night'))).toEqual({
      polarity: 'light',
      scrimAlpha: 0,
    });
  });
});
