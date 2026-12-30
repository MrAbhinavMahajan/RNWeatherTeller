import { StyleSheet, View } from 'react-native';

import type { WeatherSnapshot } from '@/core/domain/weather';
import { rankBentoCards } from '@/core/engines/bentoRanking';
import type { Polarity } from '@/core/theme/atmosphere';
import { spacing } from '@/core/theme/tokens';
import { usePreferences } from '@/features/settings/store';
import { GlassCard } from '@/shared/GlassCard';

import { BENTO_CARDS } from './cards';

interface BentoGridProps {
  snapshot: WeatherSnapshot;
  polarity: Polarity;
  ink: string;
}

export function BentoGrid({ snapshot, polarity, ink }: BentoGridProps) {
  const preferences = usePreferences();

  return (
    <View style={styles.grid}>
      {rankBentoCards(snapshot, preferences.lens, preferences.aqiScale).map((id) => {
        const { Card, wide } = BENTO_CARDS[id];
        return (
          <GlassCard key={id} polarity={polarity} style={[styles.card, wide ? styles.wide : styles.half]}>
            <Card snapshot={snapshot} ink={ink} preferences={preferences} />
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
