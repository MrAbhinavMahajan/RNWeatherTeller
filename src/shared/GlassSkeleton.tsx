import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { spacing } from '@core/theme/tokens';

const PULSE_MS = 900;
const DIM = 0.12;
const BRIGHT = 0.28;

/** Fills a card while its content loads. With Reduce Motion it does not pulse. */
export function GlassSkeleton({ ink }: { ink: string }) {
  const opacity = useSharedValue(DIM);
  useEffect(() => {
    opacity.set(
      withRepeat(
        withTiming(BRIGHT, { duration: PULSE_MS }),
        -1,
        true,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, [opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const color = { backgroundColor: ink };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.root}
    >
      <Animated.View style={[styles.title, color, pulse]} />
      <Animated.View style={[styles.body, color, pulse]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing.sm },
  title: { width: '40%', height: spacing.xs, borderRadius: spacing.xs / 2 },
  body: { flex: 1, borderRadius: spacing.xs },
});
