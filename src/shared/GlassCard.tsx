import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { mixRgb, toCss, type Polarity, type Rgb } from '@core/theme/contrast';
import { radius } from '@core/theme/tokens';

interface GlassCardProps {
  polarity: Polarity;
  /** The colour of the sky at the horizon. It tints the light on the top edge. */
  accent?: Rgb;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// The surface tint moves the backdrop away from the text colour, so contrast only rises.
const SURFACE = {
  light: { tint: 'dark', fill: 'rgba(11,18,32,0.32)', border: 'rgba(255,255,255,0.14)' },
  dark: { tint: 'light', fill: 'rgba(255,255,255,0.48)', border: 'rgba(11,18,32,0.08)' },
} as const;
const WHITE: Rgb = [255, 255, 255];
const EDGE_OPACITY = { light: 0.55, dark: 0.9 } as const;

export function GlassCard({ polarity, accent = WHITE, style, children }: GlassCardProps) {
  const surface = SURFACE[polarity];
  const frame = [styles.frame, { borderColor: surface.border }, style];
  const edge = (
    <View
      pointerEvents="none"
      style={[
        styles.edge,
        { backgroundColor: toCss(mixRgb(accent, WHITE, 0.5)), opacity: EDGE_OPACITY[polarity] },
      ]}
    />
  );

  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={40} tint={surface.tint} style={frame}>
        {edge}
        {children}
      </BlurView>
    );
  }
  return (
    <View style={[frame, { backgroundColor: surface.fill }]}>
      {edge}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  // Stops before the rounded corners, as light on a real edge does.
  edge: { position: 'absolute', top: 0, start: radius.card, end: radius.card, height: 1 },
});
