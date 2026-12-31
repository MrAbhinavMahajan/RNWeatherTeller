import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useType } from '@core/i18n/typography';
import { spacing } from '@core/theme/tokens';

export const openCities = () => router.push('/cities');

interface WeatherStatusProps {
  cityName: string;
  /** Absent while the first forecast loads. */
  onRetry?: () => void;
}

/** Shown when there is no forecast, not even an old one. */
export function WeatherStatus({ cityName, onRetry }: WeatherStatusProps) {
  const type = useType();
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Text style={[type.body, styles.text]}>
        {onRetry ? t('status.unavailable') : t('status.loading')}
      </Text>
      {onRetry && (
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={spacing.sm}>
          <Text style={[type.label, styles.text]}>{t('common.tryAgain')}</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={openCities} hitSlop={spacing.sm}>
        <Text style={[type.label, styles.text]}>{cityName} ▾</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: '#070B1E',
  },
  text: { color: '#FFFFFF', textAlign: 'center' },
});
