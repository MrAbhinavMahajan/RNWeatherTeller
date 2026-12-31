export interface ClockFormat {
  /** IANA zone of the city, for example `Asia/Kolkata`. Never the device zone. */
  timeZone: string;
  /** `ResolvedSettings.formatLocale`. */
  locale: string;
  hour12: boolean;
}

type Part = 'time' | 'hour' | 'weekday' | 'date';

declare global {
  var __aetherDateFormats: Record<string, Intl.DateTimeFormat> | undefined;
}

function partOptions(part: Part, hour12: boolean): Intl.DateTimeFormatOptions {
  'worklet';
  if (part === 'weekday') return { weekday: 'short' };
  if (part === 'date') return { day: '2-digit', month: '2-digit', year: 'numeric' };
  if (hour12)
    return part === 'hour'
      ? { hour: 'numeric', hour12: true }
      : { hour: 'numeric', minute: '2-digit', hour12: true };
  return { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
}

/** An `Intl.DateTimeFormat` is slow to create, so each JS runtime keeps its own cache. */
function dateFormat(part: Part, { timeZone, locale, hour12 }: ClockFormat): Intl.DateTimeFormat {
  'worklet';
  const cache = (globalThis.__aetherDateFormats ??= {});
  const key = `${part}|${timeZone}|${locale}|${hour12}`;
  return (cache[key] ??= new Intl.DateTimeFormat(locale, {
    timeZone,
    ...partOptions(part, hour12),
  }));
}

/** For example `5:30 PM` or `17:30`. */
export function formatTime(epochMs: number, clock: ClockFormat): string {
  'worklet';
  return dateFormat('time', clock).format(epochMs);
}

/** For example `5 PM` or `17:00`. */
export function formatHour(epochMs: number, clock: ClockFormat): string {
  return dateFormat('hour', clock).format(epochMs);
}

/** For example `Mon`. */
export function formatWeekday(epochMs: number, clock: ClockFormat): string {
  return dateFormat('weekday', clock).format(epochMs);
}

/** For example `31/12/2026` in India and `12/31/2026` in the United States. */
export function formatDate(epochMs: number, clock: ClockFormat): string {
  return dateFormat('date', clock).format(epochMs);
}

/** A number with the separators of the locale. */
export function formatNumber(value: number, locale: string, fractionDigits = 0): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}
