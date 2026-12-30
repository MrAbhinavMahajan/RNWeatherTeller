import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { WeatherSnapshot } from '@/core/domain/weather';
import type { BentoCardId } from '@/core/engines/bentoRanking';
import { formatNumber, formatTime, formatWeekday } from '@/core/engines/formatters';
import { describeNowcast } from '@/core/engines/rainNowcast';
import { aqiReading, cardinalDirection, uvReading } from '@/core/engines/scales';
import { msToGoldenHour, sunEvents } from '@/core/engines/sun';
import { nowcastText } from '@/core/i18n/weatherText';
import { spacing, tabularNums, type } from '@/core/theme/tokens';
import { useFormattedWeather } from '@/features/settings/useFormattedWeather';

export interface CardProps {
  snapshot: WeatherSnapshot;
  /** Text colour that has AA contrast on the card surface. */
  ink: string;
}

const NOWCAST_FULL_SCALE_MM = 1;
const NOWCAST_BAR_HEIGHT = spacing.lg;
const SHOW_RAIN_CHANCE_FROM_PCT = 20;
const MINUTE_MS = 60_000;

function Title({ ink, children }: { ink: string; children: ReactNode }) {
  return <Text style={[styles.title, { color: ink }]}>{children}</Text>;
}

function Figure({ ink, children }: { ink: string; children: ReactNode }) {
  return <Text style={[styles.figure, tabularNums, { color: ink }]}>{children}</Text>;
}

function Detail({ ink, children }: { ink: string; children: ReactNode }) {
  return <Text style={[type.label, tabularNums, { color: ink }]}>{children}</Text>;
}

function RainCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  return (
    <>
      <Title ink={ink}>{t('rain.title')}</Title>
      <Detail ink={ink}>{nowcastText(t, describeNowcast(snapshot.nowcast))}</Detail>
      <View style={styles.bars}>
        {snapshot.nowcast.map((point) => (
          <View
            key={point.time}
            style={[
              styles.bar,
              {
                backgroundColor: ink,
                height: Math.max(2, Math.min(1, point.precipMm / NOWCAST_FULL_SCALE_MM) * NOWCAST_BAR_HEIGHT),
              },
            ]}
          />
        ))}
      </View>
    </>
  );
}

function AirQualityCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { aqiStandard, language } = useFormattedWeather();
  const air = snapshot.airQuality;
  if (!air) return null;
  const reading = aqiReading(air, aqiStandard);
  return (
    <>
      <Title ink={ink}>{t(`aqi.title.${aqiStandard}`)}</Title>
      <Figure ink={ink}>{reading.value}</Figure>
      <Detail ink={ink}>{t(reading.band)}</Detail>
      <Detail ink={ink}>{t('aqi.pm25', { value: formatNumber(air.pm25, language) })}</Detail>
    </>
  );
}

function UvCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { uvIndex } = snapshot.current;
  return (
    <>
      <Title ink={ink}>{t('uv.title')}</Title>
      <Figure ink={ink}>{Math.round(uvIndex)}</Figure>
      <Detail ink={ink}>{t(uvReading(uvIndex).band)}</Detail>
    </>
  );
}

function SunCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { current, daily, timeZone } = snapshot;
  const clock = useFormattedWeather().clock(timeZone);
  const today = daily.findLast((day) => day.time <= current.time);
  const wait = msToGoldenHour(current.time, sunEvents(daily));
  const minutes = wait === null ? null : Math.round(wait / MINUTE_MS);

  return (
    <>
      <Title ink={ink}>{t('sun.title')}</Title>
      {today && (
        <>
          <Detail ink={ink}>{t('sun.rise', { time: formatTime(today.sunrise, clock) })}</Detail>
          <Detail ink={ink}>{t('sun.set', { time: formatTime(today.sunset, clock) })}</Detail>
        </>
      )}
      {minutes !== null && (
        <Detail ink={ink}>
          {minutes === 0
            ? t('sun.goldenNow')
            : minutes < 60
              ? t('sun.goldenInMinutes', { count: minutes })
              : t('sun.goldenInHours', { count: Math.round(minutes / 60) })}
        </Detail>
      )}
    </>
  );
}

/** The needle shows the true compass direction. It does not mirror in a right-to-left layout. */
function WindCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const format = useFormattedWeather();
  const { windKph, windDirectionDeg } = snapshot.current;
  return (
    <>
      <Title ink={ink}>{t('wind.title')}</Title>
      <View style={styles.windRow}>
        <View style={[styles.compass, { borderColor: ink }]}>
          <View style={[styles.needleFrame, { transform: [{ rotate: `${windDirectionDeg}deg` }] }]}>
            <View style={[styles.needle, { backgroundColor: ink }]} />
          </View>
        </View>
        <View style={styles.windText}>
          <Figure ink={ink}>{format.wind(windKph)}</Figure>
          <Detail ink={ink}>
            {t('wind.from', {
              unit: t(`wind.unit.${format.windUnit}`),
              direction: t(cardinalDirection(windDirectionDeg)),
            })}
          </Detail>
        </View>
      </View>
    </>
  );
}

function SevenDayCard({ snapshot, ink }: CardProps) {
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
                { backgroundColor: ink, start: percent(day.minC - weekMin), width: percent(day.maxC - day.minC) },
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

export const BENTO_CARDS: Record<BentoCardId, { Card: (props: CardProps) => ReactNode; wide: boolean }> = {
  rain: { Card: RainCard, wide: true },
  airQuality: { Card: AirQualityCard, wide: false },
  uv: { Card: UvCard, wide: false },
  sun: { Card: SunCard, wide: false },
  wind: { Card: WindCard, wide: false },
  sevenDay: { Card: SevenDayCard, wide: true },
};

const COMPASS_SIZE = spacing.xl;

const styles = StyleSheet.create({
  title: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  figure: { fontSize: 40, lineHeight: 48, fontWeight: '300' },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    height: NOWCAST_BAR_HEIGHT,
    marginTop: spacing.sm,
  },
  bar: { flex: 1, borderRadius: 1 },
  windRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  windText: { flex: 1 },
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 1,
  },
  needleFrame: { flex: 1, alignItems: 'center' },
  needle: { width: 2, height: COMPASS_SIZE / 2, borderRadius: 1 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, height: spacing.lg },
  dayName: { width: spacing.xxl + spacing.xs },
  // Number columns align to the end side, so they mirror in a right-to-left layout.
  dayChance: { width: spacing.xl, alignItems: 'flex-end' },
  dayTemp: { width: 40, alignItems: 'flex-end' },
  range: { flex: 1, height: 4, marginStart: spacing.xs, justifyContent: 'center' },
  rangeFill: { position: 'absolute', height: 4, minWidth: 4, borderRadius: 2 },
});
