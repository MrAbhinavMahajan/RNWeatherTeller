import type { ClockFormat } from '@/core/domain/preferences';

const HOUR_MS = 3_600_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Shifts the instant so that UTC getters return the city-local wall clock. */
function toCityClock(epochMs: number, utcOffsetSeconds: number): Date {
  'worklet';
  return new Date(epochMs + utcOffsetSeconds * 1000);
}

export function formatLocalHour(epochMs: number, utcOffsetSeconds: number, clock: ClockFormat): string {
  'worklet';
  const hour = toCityClock(epochMs, utcOffsetSeconds).getUTCHours();
  if (clock === '24h') return `${String(hour).padStart(2, '0')}:00`;
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function formatLocalTime(epochMs: number, utcOffsetSeconds: number, clock: ClockFormat): string {
  'worklet';
  const cityClock = toCityClock(epochMs, utcOffsetSeconds);
  const hour = cityClock.getUTCHours();
  const minute = String(cityClock.getUTCMinutes()).padStart(2, '0');
  if (clock === '24h') return `${String(hour).padStart(2, '0')}:${minute}`;
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function hoursBetween(fromMs: number, toMs: number): number {
  return (toMs - fromMs) / HOUR_MS;
}

export function formatLocalWeekday(epochMs: number, utcOffsetSeconds: number): string {
  return WEEKDAYS[toCityClock(epochMs, utcOffsetSeconds).getUTCDay()];
}

/** For example `45 min` or `2 h 05 min`. */
export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}
