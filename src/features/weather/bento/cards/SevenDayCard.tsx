import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { hoursOfDay } from '@core/engines/dayHours';
import { formatWeekday } from '@core/i18n/formatters';
import { selectionHaptic } from '@core/settings/selectionHaptic';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';

import { Title, type CardProps } from '../cardText';
import { DayRow } from './DayRow';

export default function SevenDayCard({ snapshot, ink }: CardProps) {
  const { t } = useTranslation();
  const [openDay, setOpenDay] = useState<number | null>(null);
  const { current, daily, hourly, timeZone } = snapshot;
  const clock = useFormattedWeather().clock(timeZone);
  const days = daily.slice(daily.findLastIndex((day) => day.time <= current.time));
  const week = {
    minC: Math.min(...days.map((day) => day.minC)),
    maxC: Math.max(...days.map((day) => day.maxC)),
  };

  return (
    <>
      <Title ink={ink}>{t('week.title')}</Title>
      {days.map((day, index) => (
        <DayRow
          key={day.time}
          day={day}
          name={index === 0 ? t('common.today') : formatWeekday(day.time, clock)}
          week={week}
          hours={hoursOfDay(hourly, day, days[index + 1]?.time, current.time)}
          open={openDay === day.time}
          onToggle={() => {
            setOpenDay((open) => (open === day.time ? null : day.time));
            selectionHaptic();
          }}
          clock={clock}
          ink={ink}
        />
      ))}
    </>
  );
}
