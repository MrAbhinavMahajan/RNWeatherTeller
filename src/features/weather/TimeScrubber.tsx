import { useTranslation } from 'react-i18next';
import { I18nManager, StyleSheet, View } from 'react-native';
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

import type { SkyTimeline } from '@core/engines/skyTimeline';
import { formatHour } from '@core/i18n/formatters';
import { useType } from '@core/i18n/typography';
import { spacing, tabularNums } from '@core/theme/tokens';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';

const LABEL_EVERY = 4;
const LABEL_WIDTH = 48;
const RETURN_MS = 400;
/** Time runs from the start side: left in LTR, right in RTL. Touch x and `translateX` are physical. */
const RTL = I18nManager.isRTL;

interface TimeScrubberProps {
  timeline: SkyTimeline;
  timeZone: string;
  /** Written here: 0 = now, n = the nth forecast hour. Returns to 0 on release. */
  scrub: SharedValue<number>;
  textColor: SharedValue<string>;
}

export function TimeScrubber({ timeline, timeZone, scrub, textColor }: TimeScrubberProps) {
  const { t } = useTranslation();
  const type = useType();
  const clock = useFormattedWeather().clock(timeZone);
  const lastIndex = timeline.frames.length - 1;
  const trackWidth = useSharedValue(1);
  const dragging = useSharedValue(false);

  const scrubTo = (x: number) => {
    'worklet';
    const fraction = clamp(x / trackWidth.get(), 0, 1);
    scrub.set((RTL ? 1 - fraction : fraction) * lastIndex);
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
        scheduleOnRN(selectionHaptic);
      }
    },
  );

  const labelColor = useAnimatedStyle(() => ({ color: textColor.get() }));
  const tickColor = useAnimatedStyle(() => ({ backgroundColor: textColor.get() }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: (RTL ? -1 : 1) * (scrub.get() / lastIndex) * trackWidth.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.track}
        accessibilityLabel={t('scrubber.label')}
        onLayout={(event) => trackWidth.set(event.nativeEvent.layout.width)}
      >
        {timeline.frames.map((frame, index) => {
          const start = `${(index / lastIndex) * 100}%` as const;
          const labelled = index % LABEL_EVERY === 0;
          return (
            <View key={frame.time} style={[styles.slot, { start }]}>
              <Animated.View style={[styles.tick, labelled && styles.tickTall, tickColor]} />
              {labelled && (
                // The day period can be long, for example in Kannada.
                <Animated.Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[type.caption, styles.label, tabularNums, labelColor]}
                >
                  {index === 0 ? t('common.now') : formatHour(frame.time, clock)}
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
  track: { minHeight: spacing.xxl, marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  slot: { position: 'absolute', top: spacing.xs, width: 0, alignItems: 'center' },
  tick: { width: 1, height: spacing.xs, opacity: 0.6 },
  tickTall: { height: spacing.sm, opacity: 1 },
  label: {
    width: LABEL_WIDTH,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  thumb: { position: 'absolute', top: 0, start: -1, width: 2, height: spacing.md, borderRadius: 1 },
});
