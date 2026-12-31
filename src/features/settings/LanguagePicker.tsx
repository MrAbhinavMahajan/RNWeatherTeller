import { useTranslation } from 'react-i18next';

import { LANGUAGES, type Language, type Settings } from '@core/domain/settings';
import { AUTONYMS } from '@core/i18n/loader';
import { localLanguage, resolveUiLanguage } from '@core/i18n/resolver';
import { deviceLocale } from '@core/settings/device';
import { selectLanguage } from '@core/settings/language';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useSettingsStore } from '@core/settings/store';
import { OptionSheet } from '@shared/OptionSheet';
import type { Option } from '@shared/SegmentedControl';

type Choice = Settings['language'];

/** The name of the current choice, for the settings row. */
export function useLanguageLabel(): string {
  const { t } = useTranslation();
  const choice = useSettingsStore((state) => state.language);
  if (choice === 'system') return t('settings.systemLanguage');
  return choice === 'pseudo' ? 'Pseudo' : AUTONYMS[choice];
}

interface LanguagePickerProps {
  visible: boolean;
  /** ISO 3166 region of the last GPS fix. Its language goes to the top of the list. */
  gpsRegion: string | null;
  onClose: () => void;
}

export function LanguagePicker({ visible, gpsRegion, onClose }: LanguagePickerProps) {
  const { t } = useTranslation();
  const choice = useSettingsStore((state) => state.language);
  const local = localLanguage(gpsRegion);

  const optionOf = (language: Language): Option<Choice> => ({
    value: language,
    label: AUTONYMS[language],
    detail: t(`languageName.${language}`),
  });
  const osLanguage = resolveUiLanguage('system', deviceLocale().languageCodes);
  const all: Option<Choice>[] = [
    {
      value: 'system',
      label: t('settings.systemLanguage'),
      detail: osLanguage === 'pseudo' ? undefined : AUTONYMS[osLanguage],
    },
    ...LANGUAGES.map(optionOf),
  ];
  if (__DEV__) all.push({ value: 'pseudo', label: 'Pseudo', detail: 'Development only' });

  return (
    <OptionSheet
      visible={visible}
      title={t('settings.language')}
      sections={[
        ...(local ? [{ title: t('settings.suggestedLanguage'), options: [optionOf(local)] }] : []),
        { title: t('settings.allLanguages'), options: all },
      ]}
      value={choice}
      onSelect={(next) => {
        selectionHaptic();
        selectLanguage(next);
      }}
      onClose={onClose}
    />
  );
}
