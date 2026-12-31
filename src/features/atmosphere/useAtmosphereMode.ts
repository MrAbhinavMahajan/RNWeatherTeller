import { useLowPowerMode } from 'expo-battery';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';

import type { Settings } from '@core/domain/settings';
import { useSettingsStore } from '@core/settings/store';

/** `static` = one frame, with no particles, motion or lightning. */
export type AtmosphereMode = 'live' | 'static';

export function atmosphereMode(
  shaders: Settings['atmosphere']['shaders'],
  device: { reduceMotion: boolean; lowPower: boolean },
): AtmosphereMode {
  // Reduce Motion is an accessibility need, so no setting overrides it.
  if (shaders === 'static' || device.reduceMotion) return 'static';
  return shaders === 'auto' && device.lowPower ? 'static' : 'live';
}

function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  return reduceMotion;
}

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return active;
}

/** `running` is false for a page that is not visible and while the app is in the background. */
export function useAtmosphere(visible: boolean): { mode: AtmosphereMode; running: boolean } {
  const shaders = useSettingsStore((state) => state.atmosphere.shaders);
  const mode = atmosphereMode(shaders, {
    reduceMotion: useReduceMotion(),
    lowPower: useLowPowerMode(),
  });
  const appActive = useAppActive();
  return { mode, running: mode === 'live' && visible && appActive };
}
