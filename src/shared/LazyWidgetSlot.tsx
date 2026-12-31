import { Suspense, useDeferredValue, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useType } from '@core/i18n/typography';
import { ErrorBoundary } from '@core/telemetry/ErrorBoundary';
import { spacing } from '@core/theme/tokens';

import { GlassSkeleton } from './GlassSkeleton';

interface LazyWidgetSlotProps {
  name: string;
  /** Height of the content at the default text size. The slot holds this space from the first frame. */
  height: number;
  ink: string;
  children: ReactNode;
}

/** Renders a `lazy` widget after the first frame. A widget that fails does not affect the others. */
export function LazyWidgetSlot({ name, height, ink, children }: LazyWidgetSlotProps) {
  const { t } = useTranslation();
  const type = useType();
  const { fontScale } = useWindowDimensions();
  const ready = useDeferredValue(true, false);
  const skeleton = <GlassSkeleton ink={ink} />;

  return (
    <View style={{ flexGrow: 1, minHeight: height * Math.max(1, fontScale) }}>
      <ErrorBoundary
        name={name}
        fallback={(retry) => (
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={[type.label, { color: ink }]}>{t('common.tryAgain')}</Text>
          </Pressable>
        )}
      >
        {ready ? <Suspense fallback={skeleton}>{children}</Suspense> : skeleton}
      </ErrorBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  retry: { flex: 1, minHeight: spacing.xl, alignItems: 'center', justifyContent: 'center' },
});
