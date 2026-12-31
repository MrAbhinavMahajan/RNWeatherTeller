import { useTranslation } from 'react-i18next';

import { aqiReading } from '@core/engines/aqiMapper';
import { formatNumber } from '@core/i18n/formatters';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';

import { Detail, Figure, Title, type CardProps } from '../cardText';

export default function AirQualityCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { aqiStandard, formatLocale } = useFormattedWeather();
  const air = snapshot.airQuality;
  if (!air) return null;
  const reading = aqiReading(air, aqiStandard);
  return (
    <>
      <Title ink={ink}>{t(`aqi.title.${aqiStandard}`)}</Title>
      <Figure ink={ink}>{reading.value}</Figure>
      <Detail ink={ink}>{t(reading.band)}</Detail>
      <Detail ink={ink}>{t('aqi.pm25', { value: formatNumber(air.pm25, formatLocale) })}</Detail>
    </>
  );
}
