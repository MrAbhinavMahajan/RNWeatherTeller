import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Preferences } from '@/core/domain/preferences';
import type { WeatherSnapshot } from '@/core/domain/weather';
import type { BentoCardId } from '@/core/engines/bentoRanking';
import { describeNowcast } from '@/core/engines/rainNowcast';
import { aqiReading, cardinalDirection, uvCategory } from '@/core/engines/scales';
import { msToGoldenHour, sunEvents } from '@/core/engines/sun';
import { formatDuration, formatLocalTime, formatLocalWeekday } from '@/core/engines/timezone';
import { displaySpeed, displayTemperature } from '@/core/engines/units';
import { spacing, tabularNums, type } from '@/core/theme/tokens';

export interface CardProps {
  snapshot: WeatherSnapshot;
  /** Text colour that has AA contrast on the card surface. */
  ink: string;
  preferences: Preferences;
}

const NOWCAST_FULL_SCALE_MM = 1;
const NOWCAST_BAR_HEIGHT = spacing.lg;
const SHOW_RAIN_CHANCE_FROM_PCT = 20;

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
  return (
    <>
      <Title ink={ink}>Next hour</Title>
      <Detail ink={ink}>{describeNowcast(snapshot.nowcast).text}</Detail>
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

function AirQualityCard({ snapshot, ink, preferences }: CardProps) {
  const air = snapshot.airQuality;
  if (!air) return null;
  const reading = aqiReading(air, preferences.aqiScale);
  return (
    <>
      <Title ink={ink}>{reading.scaleName}</Title>
      <Figure ink={ink}>{reading.value}</Figure>
      <Detail ink={ink}>{reading.label}</Detail>
      <Detail ink={ink}>PM2.5 {Math.round(air.pm25)} µg/m³</Detail>
    </>
  );
}

function UvCard({ snapshot, ink }: CardProps) {
  const { uvIndex } = snapshot.current;
  return (
    <>
      <Title ink={ink}>UV index</Title>
      <Figure ink={ink}>{Math.round(uvIndex)}</Figure>
      <Detail ink={ink}>{uvCategory(uvIndex).label}</Detail>
    </>
  );
}

function SunCard({ snapshot, ink, preferences: { clock } }: CardProps) {
  const { current, daily, utcOffsetSeconds } = snapshot;
  const today = daily.findLast((day) => day.time <= current.time);
  const wait = msToGoldenHour(current.time, sunEvents(daily));
  return (
    <>
      <Title ink={ink}>Sun</Title>
      {today && (
        <>
          <Detail ink={ink}>Rise {formatLocalTime(today.sunrise, utcOffsetSeconds, clock)}</Detail>
          <Detail ink={ink}>Set {formatLocalTime(today.sunset, utcOffsetSeconds, clock)}</Detail>
        </>
      )}
      {wait !== null && (
        <Detail ink={ink}>{wait === 0 ? 'Golden hour now' : `Golden hour in ${formatDuration(wait)}`}</Detail>
      )}
    </>
  );
}

function WindCard({ snapshot, ink, preferences }: CardProps) {
  const { windKph, windDirectionDeg } = snapshot.current;
  const speed = displaySpeed(windKph, preferences.speedUnit);
  return (
    <>
      <Title ink={ink}>Wind</Title>
      <View style={styles.windRow}>
        <View style={[styles.compass, { borderColor: ink }]}>
          <View style={[styles.needleFrame, { transform: [{ rotate: `${windDirectionDeg}deg` }] }]}>
            <View style={[styles.needle, { backgroundColor: ink }]} />
          </View>
        </View>
        <View>
          <Figure ink={ink}>{speed.value}</Figure>
          <Detail ink={ink}>
            {speed.label} from {cardinalDirection(windDirectionDeg)}
          </Detail>
        </View>
      </View>
    </>
  );
}

function SevenDayCard({ snapshot, ink, preferences: { temperatureUnit } }: CardProps) {
  const { current, daily, utcOffsetSeconds } = snapshot;
  const days = daily.slice(daily.findLastIndex((day) => day.time <= current.time));
  const weekMin = Math.min(...days.map((day) => day.minC));
  const weekSpan = Math.max(...days.map((day) => day.maxC)) - weekMin || 1;
  const percent = (degrees: number) => `${(degrees / weekSpan) * 100}%` as const;

  return (
    <>
      <Title ink={ink}>7 days</Title>
      {days.map((day, index) => (
        <View key={day.time} style={styles.dayRow}>
          <Text style={[type.label, styles.dayName, { color: ink }]}>
            {index === 0 ? 'Today' : formatLocalWeekday(day.time, utcOffsetSeconds)}
          </Text>
          <Text style={[type.label, tabularNums, styles.dayChance, { color: ink }]}>
            {day.precipProbabilityPct >= SHOW_RAIN_CHANCE_FROM_PCT ? `${Math.round(day.precipProbabilityPct)}%` : ''}
          </Text>
          <Text style={[type.label, tabularNums, styles.dayTemp, { color: ink }]}>{displayTemperature(day.minC, temperatureUnit)}°</Text>
          <View style={styles.range}>
            <View
              style={[
                styles.rangeFill,
                { backgroundColor: ink, left: percent(day.minC - weekMin), width: percent(day.maxC - day.minC) },
              ]}
            />
          </View>
          <Text style={[type.label, tabularNums, styles.dayTemp, { color: ink }]}>{displayTemperature(day.maxC, temperatureUnit)}°</Text>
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
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 1,
  },
  needleFrame: { flex: 1, alignItems: 'center' },
  needle: { width: 2, height: COMPASS_SIZE / 2, borderRadius: 1 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, height: spacing.lg },
  dayName: { width: spacing.xxl },
  dayChance: { width: spacing.xl, textAlign: 'right' },
  dayTemp: { width: 40, textAlign: 'right' },
  range: { flex: 1, height: 4, marginLeft: spacing.xs, justifyContent: 'center' },
  rangeFill: { position: 'absolute', height: 4, minWidth: 4, borderRadius: 2 },
});
