import { getCalendars } from 'expo-localization';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import type { Settings } from '@core/domain/settings';
import { formatTime } from '@core/i18n/formatters';
import { useType } from '@core/i18n/typography';
import { permissions } from '@core/permissions';
import { usePermission } from '@core/permissions/hooks';
import { isUsable } from '@core/permissions/rules';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useSettingsStore } from '@core/settings/store';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';
import { sheet } from '@core/theme/tokens';
import { SegmentedControl, type Option } from '@shared/SegmentedControl';

import { Field, PickerRow, Section } from './controls';

type Alert = Exclude<keyof Settings['notifications'], 'morningTime'>;

/** 05:00 to 10:00, in steps of 30 minutes. */
const TIMES = Array.from({ length: 11 }, (_, index) => {
  const minutes = 5 * 60 + index * 30;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
});

export function AlertsSection() {
  const { t } = useTranslation();
  const type = useType();
  const settings = useSettingsStore((state) => state.notifications);
  const update = useSettingsStore((state) => state.updateNotifications);
  const permission = usePermission('notifications');
  const [calendar] = getCalendars();
  const clock = useFormattedWeather().clock(calendar?.timeZone ?? 'UTC');

  // The system can take the permission away later. An alert that cannot show is not "on".
  const isOn = (alert: Alert) => settings[alert] && !!permission && isUsable(permission);
  const set = async (alert: Alert, on: boolean) => {
    selectionHaptic();
    if (!on || isUsable(await permissions.ensure('notifications', 'tap'))) update({ [alert]: on });
  };

  const onOff: Option<'on' | 'off'>[] = [
    { value: 'on', label: t('settings.on') },
    { value: 'off', label: t('settings.off') },
  ];
  const times: Option<string>[] = TIMES.map((value) => ({
    value,
    label: formatTime(new Date(`2026-01-01T${value}:00`).getTime(), clock),
  }));
  const toggle = (alert: Alert) => (
    <Field label={t(`settings.${alert}`)}>
      <SegmentedControl
        accessibilityLabel={t(`settings.${alert}`)}
        options={onOff}
        value={isOn(alert) ? 'on' : 'off'}
        onChange={(value) => void set(alert, value === 'on')}
      />
    </Field>
  );

  return (
    <Section title={t('settings.alerts')}>
      {toggle('morningBriefing')}
      {isOn('morningBriefing') && (
        <PickerRow
          label={t('settings.morningTime')}
          options={times}
          value={settings.morningTime}
          onSelect={(morningTime) => {
            selectionHaptic();
            update({ morningTime });
          }}
        />
      )}
      {toggle('rainAlerts')}
      {toggle('severeAlerts')}
      <Text style={[type.caption, { color: sheet.ink }]}>{t('settings.alertsHint')}</Text>
    </Section>
  );
}
