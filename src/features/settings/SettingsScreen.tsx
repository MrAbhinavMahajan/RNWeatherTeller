import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text } from 'react-native';

import type { Settings } from '@core/domain/settings';
import { useType } from '@core/i18n/typography';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useSettingsStore } from '@core/settings/store';
import { sheet, spacing } from '@core/theme/tokens';
import { SegmentedControl, type Option } from '@shared/SegmentedControl';

import { AlertsSection } from './AlertsSection';
import { Field, PickerRow, Section } from './controls';
import { ClearCacheRow, LanguageRow, LocationPermissionRow, RegionFormatRow } from './rows';

export function SettingsScreen({ gpsRegion }: { gpsRegion: string | null }) {
  const { t } = useTranslation();
  const type = useType();
  const settings = useSettingsStore();

  /** Applies a change with a haptic tick. */
  function change<T>(apply: (value: T) => void) {
    return (value: T) => {
      apply(value);
      selectionHaptic();
    };
  }

  const temperatures: Option<Settings['units']['temp']>[] = [
    { value: 'auto', label: t('settings.auto') },
    { value: 'c', label: '°C' },
    { value: 'f', label: '°F' },
  ];
  const winds: Option<Settings['units']['wind']>[] = [
    { value: 'auto', label: t('settings.auto') },
    ...(['kmh', 'mph', 'ms', 'kn'] as const).map((value) => ({
      value,
      label: t(`wind.unit.${value}`),
    })),
  ];
  const timeFormats: Option<Settings['units']['timeFormat']>[] = [
    { value: 'system', label: t('settings.system') },
    { value: '12h', label: t('settings.h12') },
    { value: '24h', label: t('settings.h24') },
  ];
  const aqiStandards: Option<Settings['aqiStandard']>[] = (
    ['auto', 'us_epa', 'in_naqi', 'eu_eaqi'] as const
  ).map((value) => ({ value, label: t(`settings.aqi.${value}`) }));
  const lenses: Option<Settings['lifestyleLens']>[] = (
    ['general', 'runner', 'commuter', 'photographer'] as const
  ).map((value) => ({ value, label: t(`settings.lensOption.${value}`) }));
  const skyMotions: Option<Settings['atmosphere']['shaders']>[] = [
    { value: 'auto', label: t('settings.auto') },
    { value: 'on', label: t('settings.on') },
    { value: 'static', label: t('settings.skyStill') },
  ];
  const onOff: Option<'on' | 'off'>[] = [
    { value: 'on', label: t('settings.on') },
    { value: 'off', label: t('settings.off') },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Section title={t('settings.language')}>
        <LanguageRow gpsRegion={gpsRegion} />
        <RegionFormatRow />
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
        <Text style={[type.caption, styles.text]}>{t('settings.aqiHint')}</Text>
      </Section>

      <Section title={t('settings.personal')}>
        <PickerRow
          label={t('settings.lens')}
          options={lenses}
          value={settings.lifestyleLens}
          onSelect={change((lifestyleLens) => settings.update({ lifestyleLens }))}
        />
        <Text style={[type.caption, styles.text]}>{t('settings.lensHint')}</Text>
        <Field label={t('settings.haptics')}>
          <SegmentedControl
            accessibilityLabel={t('settings.haptics')}
            options={onOff}
            value={settings.atmosphere.haptics ? 'on' : 'off'}
            onChange={change((value) => settings.updateAtmosphere({ haptics: value === 'on' }))}
          />
        </Field>
      </Section>

      <AlertsSection />

      <Section title={t('settings.sky')}>
        <Field label={t('settings.skyMotion')} hint={t('settings.skyHint')}>
          <SegmentedControl
            accessibilityLabel={t('settings.skyMotion')}
            options={skyMotions}
            value={settings.atmosphere.shaders}
            onChange={change((shaders) => settings.updateAtmosphere({ shaders }))}
          />
        </Field>
        <Field label={t('settings.parallax')}>
          <SegmentedControl
            accessibilityLabel={t('settings.parallax')}
            options={onOff}
            value={settings.atmosphere.parallax ? 'on' : 'off'}
            onChange={change((value) => settings.updateAtmosphere({ parallax: value === 'on' }))}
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
  text: { color: sheet.ink },
});
