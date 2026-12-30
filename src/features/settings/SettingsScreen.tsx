import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, I18nManager, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Settings } from '@/core/domain/settings';
import { sheet, spacing, tabularNums, type } from '@/core/theme/tokens';
import { GlassCard } from '@/shared/GlassCard';
import { OptionSheet } from '@/shared/OptionSheet';
import { SegmentedControl, type Option } from '@/shared/SegmentedControl';

import { selectionHaptic } from './selectionHaptic';
import { useSettingsStore } from './store';

const CLEARED_NOTICE_MS = 2000;
/** Each language is named in its own script, so a user can find it from any language. */
const LANGUAGE_NAMES = { en: 'English', hi: 'हिन्दी', ar: 'العربية' } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, styles.text]}>{title}</Text>
      <GlassCard polarity="light" style={styles.card}>
        {children}
      </GlassCard>
    </View>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={[type.label, styles.text]}>{label}</Text>
      {children}
      {hint && <Text style={[styles.hint, styles.text]}>{hint}</Text>}
    </View>
  );
}

interface RowProps {
  label: string;
  value: string;
  onPress: () => void;
  /** A chevron shows that the row opens a list. It points to the end side, so it mirrors in RTL. */
  chevron?: boolean;
}

function Row({ label, value, onPress, chevron = false }: RowProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={[type.label, styles.text, styles.rowLabel]}>{label}</Text>
      <Text style={[type.label, tabularNums, styles.text]}>{value}</Text>
      {chevron && <Text style={[type.label, styles.text, styles.chevron]}>›</Text>}
    </Pressable>
  );
}

interface PickerRowProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onSelect: (value: T) => void;
}

function PickerRow<T extends string>({ label, options, value, onSelect }: PickerRowProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);

  return (
    <>
      <Row label={label} value={current?.label ?? ''} chevron onPress={() => setOpen(true)} />
      <OptionSheet
        visible={open}
        title={label}
        options={options}
        value={value}
        onSelect={onSelect}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

function ClearCacheRow() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    if (!cleared) return;
    const timer = setTimeout(() => setCleared(false), CLEARED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [cleared]);

  return (
    <Row
      label={cleared ? t('settings.cacheCleared') : t('settings.clearCache')}
      value={cleared ? '✓' : ''}
      onPress={() => {
        // Drops the cached forecasts. The screens that are open fetch again.
        void queryClient.resetQueries({ queryKey: ['weather'] });
        selectionHaptic();
        setCleared(true);
      }}
    />
  );
}

function LocationPermissionRow() {
  const { t } = useTranslation();
  const [permission, , readPermission] = Location.useForegroundPermissions({ get: true });

  // The user can change the permission in the system settings, then come back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermission();
    });
    return () => subscription.remove();
  }, [readPermission]);

  return (
    <Row
      label={t('settings.locationPermission')}
      value={permission ? t(`settings.permission.${permission.status}`) : ''}
      chevron
      onPress={() => void Linking.openSettings()}
    />
  );
}

export function SettingsScreen() {
  const { t } = useTranslation();
  const settings = useSettingsStore();

  /** Applies a change with a haptic tick. */
  function change<T>(apply: (value: T) => void) {
    return (value: T) => {
      apply(value);
      selectionHaptic();
    };
  }

  const languages: Option<Settings['language']>[] = [
    { value: 'system', label: t('settings.systemLanguage') },
    { value: 'en', label: LANGUAGE_NAMES.en },
    { value: 'hi', label: LANGUAGE_NAMES.hi },
    { value: 'ar', label: LANGUAGE_NAMES.ar },
  ];
  const temperatures: Option<Settings['units']['temp']>[] = [
    { value: 'auto', label: t('settings.auto') },
    { value: 'c', label: '°C' },
    { value: 'f', label: '°F' },
  ];
  const winds: Option<Settings['units']['wind']>[] = (['kmh', 'mph', 'ms', 'kn'] as const).map((value) => ({
    value,
    label: t(`wind.unit.${value}`),
  }));
  const timeFormats: Option<Settings['units']['timeFormat']>[] = [
    { value: 'system', label: t('settings.system') },
    { value: '12h', label: t('settings.h12') },
    { value: '24h', label: t('settings.h24') },
  ];
  const aqiStandards: Option<Settings['aqiStandard']>[] = (['auto', 'us_epa', 'in_naqi', 'eu_eaqi'] as const).map(
    (value) => ({ value, label: t(`settings.aqi.${value}`) }),
  );
  const lenses: Option<Settings['lifestyleLens']>[] = (
    ['general', 'runner', 'commuter', 'photographer'] as const
  ).map((value) => ({ value, label: t(`settings.lensOption.${value}`) }));
  const onOff: Option<'on' | 'off'>[] = [
    { value: 'on', label: t('settings.on') },
    { value: 'off', label: t('settings.off') },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Section title={t('settings.language')}>
        <PickerRow
          label={t('settings.language')}
          options={languages}
          value={settings.language}
          onSelect={change((language) => settings.update({ language }))}
        />
      </Section>

      <Section title={t('settings.units')}>
        <Field label={t('settings.temperature')}>
          <SegmentedControl
            accessibilityLabel={t('settings.temperature')}
            options={temperatures}
            value={settings.units.temp}
            onChange={change((temp) => settings.updateUnits({ temp }))}
          />
        </Field>
        <PickerRow
          label={t('settings.windSpeed')}
          options={winds}
          value={settings.units.wind}
          onSelect={change((wind) => settings.updateUnits({ wind }))}
        />
        <Field label={t('settings.timeFormat')}>
          <SegmentedControl
            accessibilityLabel={t('settings.timeFormat')}
            options={timeFormats}
            value={settings.units.timeFormat}
            onChange={change((timeFormat) => settings.updateUnits({ timeFormat }))}
          />
        </Field>
      </Section>

      <Section title={t('settings.airQuality')}>
        <PickerRow
          label={t('settings.aqiStandard')}
          options={aqiStandards}
          value={settings.aqiStandard}
          onSelect={change((aqiStandard) => settings.update({ aqiStandard }))}
        />
        <Text style={[styles.hint, styles.text]}>{t('settings.aqiHint')}</Text>
      </Section>

      <Section title={t('settings.personal')}>
        <Field label={t('settings.lens')} hint={t('settings.lensHint')}>
          <SegmentedControl
            accessibilityLabel={t('settings.lens')}
            options={lenses}
            value={settings.lifestyleLens}
            onChange={change((lifestyleLens) => settings.update({ lifestyleLens }))}
          />
        </Field>
        <Field label={t('settings.haptics')}>
          <SegmentedControl
            accessibilityLabel={t('settings.haptics')}
            options={onOff}
            value={settings.atmosphere.haptics ? 'on' : 'off'}
            onChange={change((value) => settings.updateAtmosphere({ haptics: value === 'on' }))}
          />
        </Field>
      </Section>

      <Section title={t('settings.data')}>
        <ClearCacheRow />
        <LocationPermissionRow />
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: sheet.surface },
  content: { padding: spacing.md, gap: spacing.md },
  section: { gap: spacing.xs },
  sectionTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginStart: spacing.sm,
  },
  card: { padding: spacing.sm, gap: spacing.sm },
  field: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: spacing.xl },
  rowLabel: { flex: 1 },
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
  hint: { fontSize: 12, lineHeight: 16 },
  text: { color: sheet.ink },
});
