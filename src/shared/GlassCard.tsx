import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Polarity } from '@/core/theme/atmosphere';
import { radius } from '@/core/theme/tokens';

interface GlassCardProps {
  polarity: Polarity;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// The surface tint moves the backdrop away from the text colour, so contrast only rises.
const SURFACE = {
  light: { tint: 'dark', fill: 'rgba(11,18,32,0.32)', border: 'rgba(255,255,255,0.24)' },
  dark: { tint: 'light', fill: 'rgba(255,255,255,0.48)', border: 'rgba(11,18,32,0.12)' },
} as const;

export function GlassCard({ polarity, style, children }: GlassCardProps) {
  const surface = SURFACE[polarity];
  const frame = [styles.frame, { borderColor: surface.border }, style];

  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={40} tint={surface.tint} style={frame}>
        {children}
      </BlurView>
    );
  }
  return <View style={[frame, { backgroundColor: surface.fill }]}>{children}</View>;
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
