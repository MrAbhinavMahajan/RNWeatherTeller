import {
  Canvas,
  Circle,
  Fill,
  LinearGradient,
  RadialGradient,
  vec,
} from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { SkySample } from '@core/engines/skyTimeline';
import { SCRIM_RGB, type Rgb } from '@core/theme/atmosphere';

const BODY_COLOR = { sun: '#FFF4D6', moon: '#E8ECF5' } as const;
const DISC_RADIUS = 20;
const GLOW_RADIUS = 72;
const GLOW_OPACITY = 0.35;

function toSkiaColor(rgb: Rgb): number[] {
  'worklet';
  return [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 1];
}

export function SkyCanvas({ sky }: { sky: SharedValue<SkySample> }) {
  const { width, height } = useWindowDimensions();

  const gradient = useDerivedValue(() => [
    toSkiaColor(sky.get().top),
    toSkiaColor(sky.get().bottom),
  ]);
  // The arc stays in the band between the city name and the temperature.
  const body = useDerivedValue(() => {
    const { progress } = sky.get().sun;
    return {
      x: width * (0.1 + 0.8 * progress),
      y: height * (0.3 - 0.14 * Math.sin(Math.PI * progress)),
    };
  });
  const bodyColor = useDerivedValue(() => BODY_COLOR[sky.get().sun.body]);
  const glowColors = useDerivedValue(() => [bodyColor.get(), 'transparent']);
  const bodyOpacity = useDerivedValue(() => sky.get().bodyOpacity);
  const glowOpacity = useDerivedValue(() => sky.get().bodyOpacity * GLOW_OPACITY);
  const scrimColor = useDerivedValue(() => toSkiaColor(SCRIM_RGB[sky.get().polarity]));
  const scrimAlpha = useDerivedValue(() => sky.get().scrimAlpha);

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Fill>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={gradient} />
      </Fill>
      <Circle c={body} r={GLOW_RADIUS} opacity={glowOpacity}>
        <RadialGradient c={body} r={GLOW_RADIUS} colors={glowColors} />
      </Circle>
      <Circle c={body} r={DISC_RADIUS} color={bodyColor} opacity={bodyOpacity} />
      <Fill color={scrimColor} opacity={scrimAlpha} />
    </Canvas>
  );
}
