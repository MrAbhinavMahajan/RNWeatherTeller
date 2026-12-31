import CanvasKitInit, { type CanvasKit } from 'canvaskit-wasm';

import { PARTICLE_SHADER, SKY_SHADER } from '../shaders';
import { atmosphereMode } from '../useAtmosphereMode';

jest.mock('expo-battery', () => ({ useLowPowerMode: () => false }));
jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));

describe('atmosphereMode', () => {
  const normal = { reduceMotion: false, lowPower: false };

  it('is static in Low Power Mode, unless the user turned the sky on', () => {
    expect(atmosphereMode('auto', normal)).toBe('live');
    expect(atmosphereMode('auto', { ...normal, lowPower: true })).toBe('static');
    expect(atmosphereMode('on', { ...normal, lowPower: true })).toBe('live');
    expect(atmosphereMode('static', normal)).toBe('static');
  });

  it('always respects Reduce Motion', () => {
    expect(atmosphereMode('on', { ...normal, reduceMotion: true })).toBe('static');
  });
});

describe('shaders', () => {
  let canvasKit: CanvasKit;
  beforeAll(async () => {
    canvasKit = await CanvasKitInit({
      locateFile: (file) => `node_modules/canvaskit-wasm/bin/${file}`,
    });
  });

  it.each([
    ['sky', SKY_SHADER, 10],
    ['particle', PARTICLE_SHADER, 5],
  ])('the %s shader compiles in Skia', (_name, source, uniforms) => {
    const errors: string[] = [];
    const effect = canvasKit.RuntimeEffect.Make(source, (error) => errors.push(error));
    expect(errors).toEqual([]);
    expect(effect?.getUniformCount()).toBe(uniforms);
  });
});
