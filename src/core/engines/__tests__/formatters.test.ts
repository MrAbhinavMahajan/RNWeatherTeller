import type { Language } from '@/core/domain/settings';

import { NOON } from '../__fixtures__/weather';
import { formatHour, formatNumber, formatTime, formatWeekday, type ClockFormat } from '../formatters';

/** ICU puts a narrow no-break space before AM/PM. The tests compare with a plain space. */
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ');
const clock = (timeZone: string, language: Language = 'en', hour12 = true): ClockFormat => ({
  timeZone,
  language,
  hour12,
});

// NOON is 2026-06-15 12:00 UTC, a Monday.
describe('city-local time', () => {
  it('formats the same instant in the zone of each city', () => {
    expect(plain(formatTime(NOON, clock('Asia/Kolkata')))).toBe('5:30 PM');
    expect(plain(formatTime(NOON, clock('America/Los_Angeles')))).toBe('5:00 AM');
    expect(plain(formatTime(NOON, clock('Asia/Kathmandu')))).toBe('5:45 PM');
    expect(formatTime(NOON, clock('Asia/Kolkata', 'en', false))).toBe('17:30');
  });

  it('follows daylight saving time of the city', () => {
    const january = Date.UTC(2026, 0, 15, 12);
    expect(formatTime(january, clock('Europe/Zurich', 'en', false))).toBe('13:00');
    expect(formatTime(NOON, clock('Europe/Zurich', 'en', false))).toBe('14:00');
  });

  it('formats the hour for a label', () => {
    expect(plain(formatHour(NOON, clock('Europe/Zurich')))).toBe('2 PM');
    expect(formatHour(NOON, clock('Europe/Zurich', 'en', false))).toBe('14:00');
    expect(formatHour(NOON - 12 * 3_600_000, clock('UTC', 'en', false))).toBe('00:00');
  });

  it('gives the weekday of the city, not of UTC', () => {
    expect(formatWeekday(NOON, clock('UTC'))).toBe('Mon');
    expect(formatWeekday(NOON, clock('Pacific/Kiritimati'))).toBe('Tue');
  });
});

describe('locales', () => {
  it.each(['en', 'hi', 'ar'] as const)('keeps Latin digits and the city zone in %s', (language) => {
    expect(formatTime(NOON, clock('Asia/Kolkata', language, false))).toBe('17:30');
    expect(formatTime(NOON, clock('Asia/Kolkata', language))).toMatch(/5:30/);
  });

  it('names the weekday in each language', () => {
    const names = (['en', 'hi', 'ar'] as const).map((language) => formatWeekday(NOON, clock('UTC', language)));
    expect(names).toEqual(['Mon', 'सोम', 'الاثنين']);
  });

  it('uses the decimal separator of the language', () => {
    expect(formatNumber(1234.5, 'en', 1)).toBe('1,234.5');
    expect(formatNumber(1234.5, 'hi', 1)).toBe('1,234.5');
    expect(formatNumber(12.34, 'en')).toBe('12');
  });
});
