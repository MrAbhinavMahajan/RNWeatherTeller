import { useTranslation } from 'react-i18next';

import { uvReading } from '@core/engines/scales';

import { Detail, Figure, Title, type CardProps } from '../cardText';

export default function UvCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const { uvIndex } = snapshot.current;
  return (
    <>
      <Title ink={ink}>{t('uv.title')}</Title>
      <Figure ink={ink}>{Math.round(uvIndex)}</Figure>
      <Detail ink={ink}>{t(uvReading(uvIndex).band)}</Detail>
    </>
  );
}
