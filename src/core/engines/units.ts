import type { SpeedUnit, TemperatureUnit } from '@/core/domain/preferences';

const KM_PER_MILE = 1.609344;

/** A temperature in whole degrees of the display unit. */
export function displayTemperature(celsius: number, unit: TemperatureUnit): number {
  'worklet';
  return Math.round(unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
}

/** A temperature difference in whole degrees of the display unit. */
export function displayTemperatureDelta(deltaCelsius: number, unit: TemperatureUnit): number {
  return Math.round(unit === 'F' ? (deltaCelsius * 9) / 5 : deltaCelsius);
}

export function displaySpeed(kph: number, unit: SpeedUnit): { value: number; label: string } {
  return unit === 'mph'
    ? { value: Math.round(kph / KM_PER_MILE), label: 'mph' }
    : { value: Math.round(kph), label: 'km/h' };
}
