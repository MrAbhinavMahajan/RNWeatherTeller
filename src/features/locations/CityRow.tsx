import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GeoLocation } from '@core/domain/weather';
import { useType } from '@core/i18n/typography';
import { sheet, spacing } from '@core/theme/tokens';

import { GPS_CITY_ID } from './cityList';

export function IconButton({
  label,
  glyph,
  onPress,
}: {
  label: string;
  glyph: string;
  onPress: () => void;
}) {
  const type = useType();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.iconButton}
    >
      <Text style={[type.body, styles.text]}>{glyph}</Text>
    </Pressable>
  );
}

/** The GPS city has no stored text. Its labels follow the active language. */
export function useCityLabels() {
  const { t } = useTranslation();
  return (city: GeoLocation) => ({
    name: city.name || t('cities.myLocation'),
    detail: city.id === GPS_CITY_ID ? t('cities.currentLocation') : city.detail,
  });
}

export function CityRow({
  city,
  onPress,
  children,
}: {
  city: GeoLocation;
  onPress: () => void;
  children?: ReactNode;
}) {
  const type = useType();
  const { name, detail } = useCityLabels()(city);
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.rowText}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[type.body, styles.text]}
        >
          {name}
        </Text>
        {detail !== '' && <Text style={[type.label, styles.text]}>{detail}</Text>}
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: spacing.xxl },
  rowText: { flex: 1, justifyContent: 'center', minHeight: spacing.xxl },
  iconButton: {
    width: spacing.xl,
    height: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: sheet.ink },
});
