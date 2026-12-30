import type { PrecipUnit, PressureUnit, TemperatureUnit, WindUnit } from '@/core/domain/settings';

/** Domain data stays in °C, km/h, mm and hPa. These functions convert for display only. */

const WIND_PER_KMH: Record<WindUnit, number> = {
  kmh: 1,
  mph: 1 / 1.609344,
  ms: 1 / 3.6,
  kn: 1 / 1.852,
};
const MM_PER_INCH = 25.4;
const PRESSURE_PER_HPA: Record<PressureUnit, number> = {
  hpa: 1,
  inhg: 1 / 33.8638866667,
  mmhg: 1 / 1.33322387415,
};

export function convertTemperature(celsius: number, unit: TemperatureUnit): number {
  'worklet';
  return unit === 'f' ? (celsius * 9) / 5 + 32 : celsius;
}

/** A difference between two temperatures. It has no 32° offset. */
export function convertTemperatureDelta(deltaCelsius: number, unit: TemperatureUnit): number {
  return unit === 'f' ? (deltaCelsius * 9) / 5 : deltaCelsius;
}

export function convertWind(kmh: number, unit: WindUnit): number {
  return kmh * WIND_PER_KMH[unit];
}

export function convertPrecip(mm: number, unit: PrecipUnit): number {
  return unit === 'in' ? mm / MM_PER_INCH : mm;
}

export function convertPressure(hpa: number, unit: PressureUnit): number {
  return hpa * PRESSURE_PER_HPA[unit];
}
