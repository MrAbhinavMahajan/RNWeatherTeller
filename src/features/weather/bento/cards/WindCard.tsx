import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { cardinalDirection } from '@core/engines/scales';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { spacing } from '@core/theme/tokens';

import { Detail, Figure, Title, type CardProps } from '../cardText';

const COMPASS_SIZE = spacing.xl;

/** The needle shows the true compass direction. It does not mirror in a right-to-left layout. */
export default function WindCard({ snapshot, ink }: CardProps) {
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
        <View style={styles.windSpeed}>
          <Figure ink={ink}>{format.wind(windKph)}</Figure>
        </View>
      </View>
      <Detail ink={ink}>
        {t('wind.from', {
          unit: t(`wind.unit.${format.windUnit}`),
          direction: t(cardinalDirection(windDirectionDeg)),
        })}
      </Detail>
    </>
  );
}

const styles = StyleSheet.create({
  windRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  windSpeed: { flex: 1 },
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 1,
  },
  needleFrame: { flex: 1, alignItems: 'center' },
  needle: { width: 2, height: COMPASS_SIZE / 2, borderRadius: 1 },
});
