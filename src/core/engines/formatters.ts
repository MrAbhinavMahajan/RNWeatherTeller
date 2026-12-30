import type { Language } from '@/core/domain/settings';

export interface ClockFormat {
  /** IANA zone of the city, for example `Asia/Kolkata`. Never the device zone. */
  timeZone: string;
  language: Language;
  hour12: boolean;
}

type Part = 'time' | 'hour' | 'weekday';

declare global {
  var __aetherDateFormats: Record<string, Intl.DateTimeFormat> | undefined;
}

/**
 * Latin digits in all languages. The hero temperature is formatted in a worklet with no `Intl`,
 * so one digit system keeps all numbers on the screen consistent.
 */
function localeTag(language: Language): string {
  'worklet';
  return `${language}-u-nu-latn`;
}

function partOptions(part: Part, hour12: boolean): Intl.DateTimeFormatOptions {
  'worklet';
  if (part === 'weekday') return { weekday: 'short' };
  if (hour12) return part === 'hour' ? { hour: 'numeric', hour12: true } : { hour: 'numeric', minute: '2-digit', hour12: true };
  return { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
}

/** An `Intl.DateTimeFormat` is slow to create, so each JS runtime keeps its own cache. */
function dateFormat(part: Part, { timeZone, language, hour12 }: ClockFormat): Intl.DateTimeFormat {
  'worklet';
  const cache = (globalThis.__aetherDateFormats ??= {});
  const key = `${part}|${timeZone}|${language}|${hour12}`;
  return (cache[key] ??= new Intl.DateTimeFormat(localeTag(language), { timeZone, ...partOptions(part, hour12) }));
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

/** A number with the decimal separator of the language. */
export function formatNumber(value: number, language: Language, fractionDigits = 0): string {
  return new Intl.NumberFormat(localeTag(language), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}
