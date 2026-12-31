import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { msToGoldenHour, sunEvents, sunStateAt, type SunState } from '@core/engines/sun';
import { formatTime } from '@core/i18n/formatters';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { spacing } from '@core/theme/tokens';

import { Detail, Title, type CardProps } from '../cardText';

const MINUTE_MS = 60_000;
const ARC_RADIUS = 48;
const BODY_RADIUS = 6;

type SunArcProps = Pick<SunState, 'body' | 'progress'> & { ink: string };

/** East is on the left, as in the sky behind the cards. It does not mirror in a right-to-left layout. */
function SunArc({ body, progress, ink }: SunArcProps) {
  const angle = Math.PI * progress;
  return (
    <View style={styles.arcFrame}>
      <View style={styles.sky}>
        <View style={[styles.arc, { borderColor: ink }]} />
      </View>
      <View style={[styles.horizon, { backgroundColor: ink }]} />
      <View
        style={[
          styles.body,
          {
            borderColor: ink,
            // A full disc is the sun. A ring is the moon.
            backgroundColor: body === 'sun' ? ink : 'transparent',
            transform: [
              { translateX: ARC_RADIUS * (1 - Math.cos(angle)) },
              { translateY: ARC_RADIUS * (1 - Math.sin(angle)) },
            ],
          },
        ]}
      />
    </View>
  );
}

export default function SunCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { current, daily, timeZone } = snapshot;
  const clock = useFormattedWeather().clock(timeZone);
  const today = daily.findLast((day) => day.time <= current.time);
  const events = sunEvents(daily);
  const wait = msToGoldenHour(current.time, events);
  const minutes = wait === null ? null : Math.round(wait / MINUTE_MS);

  return (
    <>
      <Title ink={ink}>{t('sun.title')}</Title>
      <SunArc {...sunStateAt(current.time, events, current.isDay)} ink={ink} />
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

const styles = StyleSheet.create({
  arcFrame: {
    direction: 'ltr',
    width: 2 * (ARC_RADIUS + BODY_RADIUS),
    height: ARC_RADIUS + 2 * BODY_RADIUS,
    marginBottom: spacing.xs,
  },
  sky: {
    position: 'absolute',
    top: BODY_RADIUS,
    left: BODY_RADIUS,
    width: 2 * ARC_RADIUS,
    height: ARC_RADIUS,
    overflow: 'hidden',
    opacity: 0.5,
  },
  arc: {
    width: 2 * ARC_RADIUS,
    height: 2 * ARC_RADIUS,
    borderRadius: ARC_RADIUS,
    borderWidth: 1,
  },
  horizon: {
    position: 'absolute',
    top: ARC_RADIUS + BODY_RADIUS,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  body: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 2 * BODY_RADIUS,
    height: 2 * BODY_RADIUS,
    borderRadius: BODY_RADIUS,
    borderWidth: 1.5,
  },
});
