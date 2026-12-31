import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { formatWeekday } from '@core/i18n/formatters';
import { useType } from '@core/i18n/typography';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { spacing, tabularNums } from '@core/theme/tokens';

import { Title, type CardProps } from './cardText';

const SHOW_RAIN_CHANCE_FROM_PCT = 20;

export function SevenDayCard({ snapshot, ink }: CardProps) {
  const type = useType();
  const { t } = useTranslation();
  const format = useFormattedWeather();
  const { current, daily, timeZone } = snapshot;
  const clock = format.clock(timeZone);
  const days = daily.slice(daily.findLastIndex((day) => day.time <= current.time));
  const weekMin = Math.min(...days.map((day) => day.minC));
  const weekSpan = Math.max(...days.map((day) => day.maxC)) - weekMin || 1;
  const percent = (degrees: number) => `${(degrees / weekSpan) * 100}%` as const;
  const number = [type.label, tabularNums, { color: ink }];

  return (
    <>
      <Title ink={ink}>{t('week.title')}</Title>
      {days.map((day, index) => (
        <View key={day.time} style={styles.dayRow}>
          <Text style={[type.label, styles.dayName, { color: ink }]}>
            {index === 0 ? t('common.today') : formatWeekday(day.time, clock)}
          </Text>
          <View style={styles.dayChance}>
            {day.precipProbabilityPct >= SHOW_RAIN_CHANCE_FROM_PCT && (
              <Text style={number}>{Math.round(day.precipProbabilityPct)}%</Text>
            )}
          </View>
          <View style={styles.dayTemp}>
            <Text style={number}>{format.temperature(day.minC)}°</Text>
          </View>
          <View style={styles.range}>
            <View
              style={[
                styles.rangeFill,
                {
                  backgroundColor: ink,
                  start: percent(day.minC - weekMin),
                  width: percent(day.maxC - day.minC),
                },
              ]}
            />
          </View>
          <View style={styles.dayTemp}>
            <Text style={number}>{format.temperature(day.maxC)}°</Text>
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: spacing.lg },
  dayName: { width: spacing.xxl + spacing.xs },
  // Number columns align to the end side, so they mirror in a right-to-left layout.
  dayChance: { width: spacing.xl, alignItems: 'flex-end' },
  dayTemp: { width: 40, alignItems: 'flex-end' },
  range: { flex: 1, height: 4, marginStart: spacing.xs, justifyContent: 'center' },
  rangeFill: { position: 'absolute', height: 4, minWidth: 4, borderRadius: 2 },
});
