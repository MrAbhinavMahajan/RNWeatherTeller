import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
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
import type { Polarity, Rgb } from '@core/theme/contrast';
import { useResponsiveLayout } from '@core/theme/responsive';
import { radius, spacing, tabularNums } from '@core/theme/tokens';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { AnimatedNumber } from '@shared/AnimatedNumber';
import { AnimatedText } from '@shared/AnimatedText';
import { GlassCard } from '@shared/GlassCard';

interface HeroProps {
  cityName: string;
  onPressCity: () => void;
  onLongPressCity?: () => void;
  onPressSettings: () => void;
  snapshot: WeatherSnapshot;
  updatedAt: number;
  offline: boolean;
  sky: SharedValue<SkySample>;
  /** 0 = now. See `sampleSky`. */
  scrub: SharedValue<number>;
  textColor: SharedValue<string>;
  /** Polarity at scrub 0, when the pill is visible. */
  restPolarity: Polarity;
  accent: Rgb;
  /** Hides content that describes now during a scrub. */
  nowOnly: AnimatedStyle<ViewStyle>;
  /** 0 to 1: the temperature shrinks and fades as it scrolls away. */
  collapse: SharedValue<number>;
  /** Shown below the city name. */
  banner: ReactNode;
}

export function Hero({
  cityName,
  onPressCity,
  onLongPressCity,
  onPressSettings,
  snapshot,
  updatedAt,
  offline,
  sky,
  scrub,
  textColor,
  restPolarity,
  accent,
  nowOnly,
  collapse,
  banner,
}: HeroProps) {
  const layout = useResponsiveLayout();
  const type = useType();
  const { t } = useTranslation();
  const format = useFormattedWeather();
  const { current, daily, timeZone } = snapshot;
  const clockFormat = format.clock(timeZone);
  const unit = format.temp;

  const today = daily.findLast((day) => day.time <= current.time);
  const delta = compareToYesterday(snapshot, unit);
  const updated = t(offline ? 'hero.offline' : 'hero.updated', {
    time: formatTime(updatedAt, clockFormat),
  });

  const clock = useDerivedValue(() =>
    scrub.get() === 0 ? updated : formatTime(sky.get().time, clockFormat),
  );
  const temperature = useDerivedValue(() =>
    Math.round(convertTemperature(sky.get().temperatureC, unit)),
  );
  const color = useAnimatedStyle(() => ({ color: textColor.get() }));

  const shrink = useAnimatedStyle(() => ({
    opacity: 1 - collapse.get(),
    transform: [{ scale: 1 - 0.4 * collapse.get() }],
  }));

  return (
    <View style={styles.root}>
      <View style={{ minHeight: layout.headerHeight }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('hero.openCities', { city: cityName })}
          hitSlop={spacing.sm}
          onPress={onPressCity}
          onLongPress={onLongPressCity}
          style={styles.city}
        >
          <Animated.Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[type.title, color]}
          >
            {cityName} ▾
          </Animated.Text>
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
        <AnimatedText text={clock} initialText={updated} style={[type.label, tabularNums, color]} />
        <Animated.View style={nowOnly}>{banner}</Animated.View>
      </View>

      <View>
        <Animated.View style={[styles.temperature, shrink]}>
          <AnimatedNumber
            value={temperature}
            suffix="°"
            accessibilityLabel={`${format.temperature(current.temperatureC)}°`}
            style={[type.hero, layout.hero, tabularNums, color]}
          />
        </Animated.View>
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
            <GlassCard polarity={restPolarity} accent={accent} style={styles.pill}>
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
  // Leaves space for the settings button.
  city: { alignSelf: 'flex-start', marginEnd: spacing.xxl },
  settings: { position: 'absolute', top: 0, end: 0 },
  temperature: { transformOrigin: I18nManager.isRTL ? 'right bottom' : 'left bottom' },
  summary: { marginTop: spacing.sm },
  pill: {
    alignSelf: 'flex-start',
    marginVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
