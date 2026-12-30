import * as Haptics from 'expo-haptics';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  clamp,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { SkyTimeline } from '@/core/engines/skyTimeline';
import { formatLocalHour } from '@/core/engines/timezone';
import { spacing, tabularNums } from '@/core/theme/tokens';
import { usePreferences } from '@/features/settings/store';

const LABEL_EVERY = 4;
const LABEL_WIDTH = 48;
const RETURN_MS = 400;

function hourTick() {
  void Haptics.selectionAsync();
}

interface TimeScrubberProps {
  timeline: SkyTimeline;
  utcOffsetSeconds: number;
  /** Written here: 0 = now, n = the nth forecast hour. Returns to 0 on release. */
  scrub: SharedValue<number>;
  textColor: SharedValue<string>;
}

export function TimeScrubber({ timeline, utcOffsetSeconds, scrub, textColor }: TimeScrubberProps) {
  const clock = usePreferences((state) => state.clock);
  const lastIndex = timeline.frames.length - 1;
  const trackWidth = useSharedValue(1);
  const dragging = useSharedValue(false);

  const scrubTo = (x: number) => {
    'worklet';
    scrub.set(clamp(x / trackWidth.get(), 0, 1) * lastIndex);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (event) => {
      'worklet';
      dragging.set(true);
      scrubTo(event.x);
    },
    onUpdate: (event) => {
      'worklet';
      scrubTo(event.x);
    },
    onFinalize: () => {
      'worklet';
      dragging.set(false);
      scrub.set(withTiming(0, { duration: RETURN_MS }));
    },
  });

  useAnimatedReaction(
    () => Math.round(scrub.get()),
    (hour, previousHour) => {
      if (dragging.get() && previousHour !== null && hour !== previousHour) {
        scheduleOnRN(hourTick);
      }
    },
  );

  const labelColor = useAnimatedStyle(() => ({ color: textColor.get() }));
  const tickColor = useAnimatedStyle(() => ({ backgroundColor: textColor.get() }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: (scrub.get() / lastIndex) * trackWidth.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.track}
        accessibilityLabel="24-hour forecast. Drag to preview an hour."
        onLayout={(event) => trackWidth.set(event.nativeEvent.layout.width)}>
        {timeline.frames.map((frame, index) => {
          const left = `${(index / lastIndex) * 100}%` as const;
          const labelled = index % LABEL_EVERY === 0;
          return (
            <View key={frame.time} style={[styles.slot, { left }]}>
              <Animated.View style={[styles.tick, labelled && styles.tickTall, tickColor]} />
              {labelled && (
                <Animated.Text style={[styles.label, tabularNums, labelColor]}>
                  {index === 0 ? 'Now' : formatLocalHour(frame.time, utcOffsetSeconds, clock)}
                </Animated.Text>
              )}
            </View>
          );
        })}
        <Animated.View style={[styles.thumb, tickColor, thumb]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: { height: spacing.xxl, marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  slot: { position: 'absolute', top: spacing.xs, width: 0, alignItems: 'center' },
  tick: { width: 1, height: spacing.xs, opacity: 0.6 },
  tickTall: { height: spacing.sm, opacity: 1 },
  label: {
    width: LABEL_WIDTH,
    marginTop: spacing.xs,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  thumb: { position: 'absolute', top: 0, left: -1, width: 2, height: spacing.md, borderRadius: 1 },
});
