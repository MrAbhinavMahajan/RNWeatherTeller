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

/** The UTC getters of the result give the wall-clock time at the UTC offset. */
const atUtcOffset = (unixSeconds: number, utcOffsetSeconds: number) =>
  new Date((unixSeconds + utcOffsetSeconds) * 1000);

/** Example: "03:05 pm". */
export function formatTime(unixSeconds: number, utcOffsetSeconds: number) {
  const date = atUtcOffset(unixSeconds, utcOffsetSeconds);
  const hours = date.getUTCHours();
  return `${pad(hours % 12 || 12)}:${pad(date.getUTCMinutes())} ${
    hours < 12 ? 'am' : 'pm'
  }`;
}

/** Example: "Sunday, 30 Dec". */
export function formatDate(unixSeconds: number, utcOffsetSeconds: number) {
  const date = atUtcOffset(unixSeconds, utcOffsetSeconds);
  return `${WEEKDAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${
    MONTHS[date.getUTCMonth()]
  }`;
}

export const weekday = (unixSeconds: number, utcOffsetSeconds: number) =>
  WEEKDAYS[atUtcOffset(unixSeconds, utcOffsetSeconds).getUTCDay()];

/** Returns the current Unix time and renders again at the start of each minute. */
export function useCurrentMinute(): number {
  const [nowMs, setNowMs] = useState(Date.now);

  useEffect(() => {
    const msToNextMinute = MS_PER_MINUTE - (nowMs % MS_PER_MINUTE);
    const timer = setTimeout(() => setNowMs(Date.now()), msToNextMinute);
    return () => clearTimeout(timer);
  }, [nowMs]);

  return Math.floor(nowMs / 1000);
}
