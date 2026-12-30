import {useEffect, useState} from 'react';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MS_PER_MINUTE = 60000;

const pad = (value: number) => String(value).padStart(2, '0');

const formatTime = (hours: number, minutes: number) =>
  `${pad(hours % 12 || 12)}:${pad(minutes)} ${hours < 12 ? 'am' : 'pm'}`;

/** The UTC getters of the result give the wall-clock time at the UTC offset. */
const atUtcOffset = (unixSeconds: number, utcOffsetSeconds: number) =>
  new Date((unixSeconds + utcOffsetSeconds) * 1000);

/** Device-local time, for example "03:05 pm". */
export const formatDeviceTime = (date: Date) =>
  formatTime(date.getHours(), date.getMinutes());

/** Device-local date, for example "Sunday, 30 Dec". */
export const formatDeviceDate = (date: Date) =>
  `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;

export const formatTimeAtUtcOffset = (
  unixSeconds: number,
  utcOffsetSeconds: number,
) => {
  const date = atUtcOffset(unixSeconds, utcOffsetSeconds);
  return formatTime(date.getUTCHours(), date.getUTCMinutes());
};

export const weekdayAtUtcOffset = (
  unixSeconds: number,
  utcOffsetSeconds: number,
) => WEEKDAYS[atUtcOffset(unixSeconds, utcOffsetSeconds).getUTCDay()];

/** Returns the current time and renders again at the start of each minute. */
export function useCurrentMinute(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const msToNextMinute = MS_PER_MINUTE - (now.getTime() % MS_PER_MINUTE);
    const timer = setTimeout(() => setNow(new Date()), msToNextMinute);
    return () => clearTimeout(timer);
  }, [now]);

  return now;
}
