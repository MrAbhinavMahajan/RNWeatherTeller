import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useDeferredValue } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { SkySample } from '@core/engines/skyTimeline';
import { useSettingsStore } from '@core/settings/store';
import { SCRIM_RGB, toCss } from '@core/theme/contrast';
import { useResponsiveLayout } from '@core/theme/responsive';

import { Parallax, type Offset } from './Parallax';
import { PARTICLE_SHADER, SKY_SHADER } from './shaders';
import { useAtmosphere } from './useAtmosphereMode';
import { useSkyClock } from './useSkyClock';

function compile(source: string) {
  const effect = Skia.RuntimeEffect.Make(source);
  if (!effect) throw new Error('A sky shader does not compile');
  return effect;
}

const sky = compile(SKY_SHADER);
const particles = compile(PARTICLE_SHADER);

interface SkyStageProps {
  sample: SharedValue<SkySample>;
  /** False for a city page that is not on the screen. */
  visible: boolean;
}

export function SkyStage({ sample, visible }: SkyStageProps) {
  const { width, height } = useWindowDimensions();
  const { arc } = useResponsiveLayout();
  const { mode, running } = useAtmosphere(visible);
  // The gradient is on the first frame. The particles follow it.
  const particlesReady = useDeferredValue(mode === 'live', false);
  const parallax = useSettingsStore((state) => state.atmosphere.parallax);
  const time = useSkyClock(running);
  const offset = useSharedValue<Offset>({ x: 0, y: 0 });

  const skyUniforms = useDerivedValue(() => {
    const { stops, sun, bodyOpacity, stars, weather } = sample.get();
    const { x, y } = offset.get();
    return {
      uSize: [width, height],
      uTime: time.get(),
      uStops: stops.flatMap((color) => color.map((channel) => channel / 255)),
      uBody: [
        width * (0.1 + 0.8 * sun.progress),
        arc.bottom - arc.rise * Math.sin(Math.PI * sun.progress),
      ],
      uBodyOpacity: bodyOpacity,
      uMoon: sun.body === 'moon' ? 1 : 0,
      uClouds: weather.clouds,
      uStars: stars,
      uLightning: mode === 'live' ? weather.storm : 0,
      uParallax: [x, y],
    };
  });
  const particleUniforms = useDerivedValue(() => {
    const { weather } = sample.get();
    const { x, y } = offset.get();
    return {
      uSize: [width, height],
      uTime: time.get(),
      uRain: weather.rain + weather.storm,
      uSnow: weather.snow,
      uParallax: [x, y],
    };
  });
  const scrimColor = useDerivedValue(() => toCss(SCRIM_RGB[sample.get().polarity]));
  const scrimAlpha = useDerivedValue(() => sample.get().scrimAlpha);

  return (
    <>
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill>
          <Shader source={sky} uniforms={skyUniforms} />
        </Fill>
        {particlesReady && (
          <Fill>
            <Shader source={particles} uniforms={particleUniforms} />
          </Fill>
        )}
        <Fill color={scrimColor} opacity={scrimAlpha} />
      </Canvas>
      {running && parallax && <Parallax offset={offset} />}
    </>
  );
}
