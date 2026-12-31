import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import type { WeatherSnapshot } from '@core/domain/weather';
import { buildHumanSummary } from '@core/engines/humanSummary';
import type { SkySample } from '@core/engines/skyTimeline';
import { convertTemperature } from '@core/engines/units';
import { compareToYesterday } from '@core/engines/vsYesterday';
import { formatTime } from '@core/i18n/formatters';
import { useType } from '@core/i18n/typography';
import { deltaText, summaryText } from '@core/i18n/weatherText';
import type { Polarity } from '@core/theme/atmosphere';
import { radius, spacing, tabularNums } from '@core/theme/tokens';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { AnimatedText } from '@shared/AnimatedText';
import { GlassCard } from '@shared/GlassCard';

/** Space for the sun and moon arc, above the temperature. */
const HEADER_FRACTION = 0.3;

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
  /** Shown below the city name. */
  banner: ReactNode;
}

export function Hero({
  cityName,
  onPressCity,
  onPressSettings,
  snapshot,
  sky,
  scrub,
  textColor,
  restPolarity,
  nowOnly,
  banner,
}: HeroProps) {
  const { height } = useWindowDimensions();
  const type = useType();
  const { t } = useTranslation();
  const format = useFormattedWeather();
  const { current, daily, timeZone } = snapshot;
  const clockFormat = format.clock(timeZone);
  const unit = format.temp;

  const today = daily.findLast((day) => day.time <= current.time);
  const delta = compareToYesterday(snapshot, unit);
  const updatedAt = t('hero.updated', { time: formatTime(current.time, clockFormat) });

  const clock = useDerivedValue(() =>
    scrub.get() === 0 ? updatedAt : formatTime(sky.get().time, clockFormat),
  );
  const temperature = useDerivedValue(
    () => `${Math.round(convertTemperature(sky.get().temperatureC, unit))}°`,
  );
  const color = useAnimatedStyle(() => ({ color: textColor.get() }));

  return (
    <View style={styles.root}>
      <View style={{ minHeight: height * HEADER_FRACTION }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('hero.openCities', { city: cityName })}
          hitSlop={spacing.sm}
          onPress={onPressCity}
          style={styles.city}
        >
          <Animated.Text style={[type.title, color]}>{cityName} ▾</Animated.Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('hero.settings')}
          hitSlop={spacing.sm}
          onPress={onPressSettings}
          style={styles.settings}
        >
          <Animated.Text style={[type.title, color]}>⚙</Animated.Text>
        </Pressable>
        <AnimatedText
          text={clock}
          initialText={updatedAt}
          style={[type.label, tabularNums, color]}
        />
        <Animated.View style={nowOnly}>{banner}</Animated.View>
      </View>

      <View>
        <AnimatedText
          text={temperature}
          initialText={`${format.temperature(current.temperatureC)}°`}
          style={[type.hero, tabularNums, color]}
        />
        {today && (
          <Animated.Text style={[type.label, tabularNums, color]}>
            {t('hero.highLow', {
              high: format.temperature(today.maxC),
              low: format.temperature(today.minC),
            })}
          </Animated.Text>
        )}
        <Animated.View style={nowOnly}>
          <Animated.Text style={[type.body, styles.summary, color]}>
            {summaryText(t, buildHumanSummary(snapshot), clockFormat)}
          </Animated.Text>
          {delta && (
            <GlassCard polarity={restPolarity} style={styles.pill}>
              <Animated.Text style={[type.label, tabularNums, color]}>
                {t('hero.vsYesterday', { delta: deltaText(t, delta) })}
              </Animated.Text>
            </GlassCard>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The readout is in the layout flow, so long text pushes the scrubber down and nothing overlaps.
  root: { flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  city: { alignSelf: 'flex-start' },
  settings: { position: 'absolute', top: 0, end: 0 },
  summary: { marginTop: spacing.sm },
  pill: {
    alignSelf: 'flex-start',
    marginVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
