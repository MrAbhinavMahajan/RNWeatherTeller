import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ensureLanguage } from '@core/i18n/loader';
import { suggestLanguage } from '@core/i18n/resolver';
import { typeFor, useType } from '@core/i18n/typography';
import type { Polarity, Rgb } from '@core/theme/contrast';
import { spacing } from '@core/theme/tokens';
import { selectLanguage } from '@core/settings/language';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useSettingsStore } from '@core/settings/store';
import { useResolvedSettings } from '@core/settings/useFormattedWeather';
import { GlassCard } from '@shared/GlassCard';

import { useLocations } from './store';

interface LanguageSuggestionProps {
  polarity: Polarity;
  accent: Rgb;
  ink: string;
}

/** Offers the local language of the GPS region. It never changes the language without a tap. */
export function LanguageSuggestion({ polarity, accent, ink }: LanguageSuggestionProps) {
  const { t, i18n } = useTranslation();
  const type = useType();
  const { uiLanguage } = useResolvedSettings();
  const gpsRegion = useLocations((state) => state.gpsRegion);
  const dismissedRegions = useSettingsStore((state) => state.dismissedRegions);
  const dismissRegion = useSettingsStore((state) => state.dismissRegion);

  const suggested = suggestLanguage(gpsRegion, uiLanguage, dismissedRegions);
  if (!suggested || !gpsRegion) return null;
  ensureLanguage(suggested);

  return (
    <GlassCard polarity={polarity} accent={accent} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        style={styles.offer}
        onPress={() => {
          selectionHaptic();
          selectLanguage(suggested);
        }}
      >
        <Text style={[typeFor(suggested).label, { color: ink }]}>
          {i18n.getFixedT(suggested)('suggestion.viewIn')}
        </Text>
        <Text style={[type.caption, { color: ink }]}>
          {t('suggestion.switchTo', { language: t(`languageName.${suggested}`) })}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('suggestion.dismiss')}
        style={styles.close}
        onPress={() => dismissRegion(gpsRegion)}
      >
        <Text style={[type.label, { color: ink }]}>✕</Text>
      </Pressable>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  offer: { flexShrink: 1, paddingVertical: spacing.xs, paddingStart: spacing.sm },
  close: {
    minWidth: spacing.xl,
    minHeight: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
