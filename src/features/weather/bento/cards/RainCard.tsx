import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { describeNowcast } from '@core/engines/rainNowcast';
import { nowcastText } from '@core/i18n/weatherText';
import { spacing } from '@core/theme/tokens';

import { Detail, Title, type CardProps } from '../cardText';

const NOWCAST_FULL_SCALE_MM = 1;
const NOWCAST_BAR_HEIGHT = spacing.lg;

export default function RainCard({ snapshot, ink }: CardProps) {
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
                height: Math.max(
                  2,
                  Math.min(1, point.precipMm / NOWCAST_FULL_SCALE_MM) * NOWCAST_BAR_HEIGHT,
                ),
              },
            ]}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    height: NOWCAST_BAR_HEIGHT,
    marginTop: spacing.sm,
  },
  bar: { flex: 1, borderRadius: 1 },
});
