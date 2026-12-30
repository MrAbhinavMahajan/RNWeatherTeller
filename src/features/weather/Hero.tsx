import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import type { WeatherSnapshot } from '@/core/domain/weather';
import { buildHumanSummary } from '@/core/engines/humanSummary';
import type { SkySample } from '@/core/engines/skyTimeline';
import { formatLocalTime } from '@/core/engines/timezone';
import { displayTemperature } from '@/core/engines/units';
import { compareToYesterday } from '@/core/engines/vsYesterday';
import type { Polarity } from '@/core/theme/atmosphere';
import { radius, spacing, tabularNums, type } from '@/core/theme/tokens';
import { AnimatedText } from '@/shared/AnimatedText';
import { usePreferences } from '@/features/settings/store';
import { GlassCard } from '@/shared/GlassCard';

interface HeroProps {
  cityName: string;
  onPressCity: () => void;
  onPressSettings: () => void;
  snapshot: WeatherSnapshot;
  sky: SharedValue<SkySample>;
  /** 0 = now. See `sampleSky`. */
  scrub: SharedValue<number>;
  textColor: SharedValue<string>;
  /** Polarity at scrub 0, when the pill is visible. */
  restPolarity: Polarity;
  /** Hides content that describes now during a scrub. */
  nowOnly: AnimatedStyle<ViewStyle>;
}

export function Hero({
  cityName,
  onPressCity,
  onPressSettings,
  snapshot, sky, scrub, textColor, restPolarity,
  nowOnly,
}: HeroProps) {
  const unit = usePreferences((state) => state.temperatureUnit);
  const clockFormat = usePreferences((state) => state.clock);
  const { current, daily, utcOffsetSeconds } = snapshot;
  const today = daily.findLast((day) => day.time <= current.time);
  const delta = compareToYesterday(snapshot, unit);
  const updatedAt = `Updated ${formatLocalTime(current.time, utcOffsetSeconds, clockFormat)}`;

  const clock = useDerivedValue(() =>
    scrub.get() === 0 ? updatedAt : formatLocalTime(sky.get().time, utcOffsetSeconds, clockFormat),
  );
  const temperature = useDerivedValue(() => `${displayTemperature(sky.get().temperatureC, unit)}°`);
  const color = useAnimatedStyle(() => ({ color: textColor.get() }));

  return (
    <View style={styles.root}>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${cityName}. Open the city list.`}
          hitSlop={spacing.sm}
          onPress={onPressCity}
          style={styles.city}>
          <Animated.Text style={[type.title, color]}>{cityName} ▾</Animated.Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={spacing.sm}
          onPress={onPressSettings}
          style={styles.settings}>
          <Animated.Text style={[type.title, color]}>⚙</Animated.Text>
        </Pressable>
        <AnimatedText text={clock} initialText={updatedAt} style={[type.label, tabularNums, color]} />
      </View>

      <View style={styles.readout}>
        <AnimatedText
          text={temperature}
          initialText={`${displayTemperature(current.temperatureC, unit)}°`}
          style={[type.hero, tabularNums, color]}
        />
        {today && (
          <Animated.Text style={[type.label, tabularNums, color]}>
            H {displayTemperature(today.maxC, unit)}° · L {displayTemperature(today.minC, unit)}°
          </Animated.Text>
        )}
        <Animated.View style={nowOnly}>
          <Animated.Text style={[type.body, styles.summary, color]}>
            {buildHumanSummary(snapshot, clockFormat).text}
          </Animated.Text>
          {delta && (
            <GlassCard polarity={restPolarity} style={styles.pill}>
              <Animated.Text style={[type.label, tabularNums, color]}>vs. yesterday: {delta}</Animated.Text>
            </GlassCard>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  city: { alignSelf: 'flex-start' },
  settings: { position: 'absolute', top: 0, right: 0 },
  readout: { position: 'absolute', top: '34%', left: spacing.md, right: spacing.md },
  summary: { marginTop: spacing.sm },
  pill: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
