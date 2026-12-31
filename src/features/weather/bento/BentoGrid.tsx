import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { WeatherSnapshot } from '@core/domain/weather';
import { rankBentoCards, type BentoCardId } from '@core/engines/bentoRanking';
import type { Polarity, Rgb } from '@core/theme/contrast';
import { spacing } from '@core/theme/tokens';
import { useSettingsStore } from '@core/settings/store';
import { useResolvedSettings } from '@core/settings/useFormattedWeather';
import { GlassCard } from '@shared/GlassCard';
import { LazyWidgetSlot } from '@shared/LazyWidgetSlot';

import type { CardProps } from './cardText';

interface Widget {
  Card: LazyExoticComponent<ComponentType<CardProps>>;
  wide: boolean;
  /** See `LazyWidgetSlot`. */
  height: number;
}

const WIDGETS: Record<BentoCardId, Widget> = {
  rain: { Card: lazy(() => import('./cards/RainCard')), wide: true, height: 96 },
  airQuality: { Card: lazy(() => import('./cards/AirQualityCard')), wide: false, height: 120 },
  uv: { Card: lazy(() => import('./cards/UvCard')), wide: false, height: 96 },
  sun: { Card: lazy(() => import('./cards/SunCard')), wide: false, height: 140 },
  wind: { Card: lazy(() => import('./cards/WindCard')), wide: false, height: 120 },
  sevenDay: { Card: lazy(() => import('./cards/SevenDayCard')), wide: true, height: 360 },
};
/** From this text size, two cards do not fit side by side. */
const ONE_COLUMN_FROM_FONT_SCALE = 1.3;

interface BentoGridProps {
  snapshot: WeatherSnapshot;
  polarity: Polarity;
  accent: Rgb;
  ink: string;
}

export function BentoGrid({ snapshot, polarity, accent, ink }: BentoGridProps) {
  const lens = useSettingsStore((state) => state.lifestyleLens);
  const { aqiStandard } = useResolvedSettings();
  const oneColumn = useWindowDimensions().fontScale >= ONE_COLUMN_FROM_FONT_SCALE;

  return (
    <View style={styles.grid}>
      {rankBentoCards(snapshot, lens, aqiStandard).map((id) => {
        const { Card, wide, height } = WIDGETS[id];
        return (
          <GlassCard
            key={id}
            polarity={polarity}
            accent={accent}
            style={[styles.card, wide || oneColumn ? styles.wide : styles.half]}
          >
            <LazyWidgetSlot name={id} height={height} ink={ink}>
              <Card snapshot={snapshot} ink={ink} />
            </LazyWidgetSlot>
          </GlassCard>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.md },
  card: { padding: spacing.sm },
  wide: { width: '100%' },
  // A half card with no neighbour in its row grows to full width.
  half: { flexBasis: '40%', flexGrow: 1 },
});
