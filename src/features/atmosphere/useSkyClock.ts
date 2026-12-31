import { useEffect } from 'react';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

/** Shader floats lose precision with a large time, so the clock starts again after one hour. */
const WRAP_S = 3600;

/** Seconds of visible animation. It stops when `running` is false, and continues from there. */
export function useSkyClock(running: boolean): SharedValue<number> {
  const seconds = useSharedValue(0);
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    seconds.set((seconds.get() + (timeSincePreviousFrame ?? 0) / 1000) % WRAP_S);
  }, false);

  useEffect(() => frame.setActive(running), [frame, running]);
  return seconds;
}
