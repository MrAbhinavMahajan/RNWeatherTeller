import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { DailyPoint, HourlyPoint } from '@core/domain/weather';
import { formatHour, type ClockFormat } from '@core/i18n/formatters';
import { useType } from '@core/i18n/typography';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { spacing, tabularNums } from '@core/theme/tokens';

const SHOW_RAIN_CHANCE_FROM_PCT = 20;
/** A row has six parts, so its text cannot grow with the full system text size. */
const MAX_FONT_SCALE = 1.3;

const rainChance = (percent: number) =>
  percent >= SHOW_RAIN_CHANCE_FROM_PCT ? `${Math.round(percent)}%` : '';

interface DayRowProps {
  day: DailyPoint;
  name: string;
  /** Lowest and highest temperature of the week. */
  week: { minC: number; maxC: number };
  /** The hours to show when the row is open. Empty = the row does not open. */
  hours: HourlyPoint[];
  open: boolean;
  onToggle: () => void;
  clock: ClockFormat;
  ink: string;
}

export function DayRow({ day, name, week, hours, open, onToggle, clock, ink }: DayRowProps) {
  const type = useType();
  const { t } = useTranslation();
  const format = useFormattedWeather();
  const span = week.maxC - week.minC || 1;
  const percent = (degrees: number) => `${(degrees / span) * 100}%` as const;
  const number = [type.label, tabularNums, { color: ink }];
  const small = [type.caption, tabularNums, styles.hourText, { color: ink }];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('week.hoursHint')}
        accessibilityState={{ expanded: open }}
        disabled={hours.length === 0}
        onPress={onToggle}
        style={styles.row}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[type.label, styles.name, { color: ink }]}
        >
          {name}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[number, styles.chance]}
        >
          {rainChance(day.precipProbabilityPct)}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[number, styles.temperature]}
        >
          {format.temperature(day.minC)}°
        </Text>
        <View style={styles.range}>
          <View
            style={[
              styles.rangeFill,
              {
                backgroundColor: ink,
                start: percent(day.minC - week.minC),
                width: percent(day.maxC - day.minC),
              },
            ]}
          />
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[number, styles.temperature]}
        >
          {format.temperature(day.maxC)}°
        </Text>
      </Pressable>
      {open && (
        <Animated.View entering={FadeIn} style={styles.hours}>
          {hours.map((hour) => (
            <View key={hour.time} accessible style={styles.hour}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={small}>
                {formatHour(hour.time, clock)}
              </Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[number, styles.hourText]}>
                {format.temperature(hour.temperatureC)}°
              </Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={small}>
                {rainChance(hour.precipProbabilityPct)}
              </Text>
            </View>
          ))}
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: spacing.xl },
  name: { width: spacing.xxl + spacing.xs },
  // Number columns align to the end side, so they mirror in a right-to-left layout.
  chance: { width: spacing.xl, textAlign: 'end' },
  temperature: { width: 40, textAlign: 'end' },
  range: { flex: 1, height: 4, marginStart: spacing.xs, justifyContent: 'center' },
  rangeFill: { position: 'absolute', height: 4, minWidth: 4, borderRadius: 2 },
  hours: { flexDirection: 'row', gap: 4, paddingBottom: spacing.sm },
  hour: { flex: 1 },
  hourText: { textAlign: 'center' },
});
