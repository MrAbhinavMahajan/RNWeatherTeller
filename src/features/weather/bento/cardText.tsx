import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import type { WeatherSnapshot } from '@core/domain/weather';
import { useType } from '@core/i18n/typography';
import { spacing, tabularNums } from '@core/theme/tokens';

export interface CardProps {
  snapshot: WeatherSnapshot;
  /** Text colour that has AA contrast on the card surface. */
  ink: string;
}

export function Title({ ink, children }: { ink: string; children: ReactNode }) {
  const type = useType();
  return <Text style={[type.overline, styles.title, { color: ink }]}>{children}</Text>;
}

export function Figure({ ink, children }: { ink: string; children: ReactNode }) {
  return (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={1.5}
      style={[styles.figure, tabularNums, { color: ink }]}
    >
      {children}
    </Text>
  );
}

export function Detail({ ink, children }: { ink: string; children: ReactNode }) {
  const type = useType();
  return <Text style={[type.label, tabularNums, { color: ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { marginBottom: spacing.xs },
  figure: { fontSize: 40, lineHeight: 48, fontWeight: '300' },
});
