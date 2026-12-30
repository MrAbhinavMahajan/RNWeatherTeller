import type { AqiScale } from '@/core/domain/preferences';
import type { AirQuality } from '@/core/domain/weather';

export interface ScaleReading {
  label: string;
  /** True when the level calls for action. */
  elevated: boolean;
}

export interface AqiReading extends ScaleReading {
  value: number;
  scaleName: string;
}

/** `[upper limit of the index band, label]`, in ascending order. The last band has no limit. */
type Bands = readonly (readonly [number, string])[];

const US_BANDS: Bands = [
  [50, 'Good'],
  [100, 'Moderate'],
  [150, 'Unhealthy for sensitive groups'],
  [200, 'Unhealthy'],
  [300, 'Very unhealthy'],
  [Infinity, 'Hazardous'],
];
const EU_BANDS: Bands = [
  [20, 'Good'],
  [40, 'Fair'],
  [60, 'Moderate'],
  [80, 'Poor'],
  [100, 'Very poor'],
  [Infinity, 'Extremely poor'],
];
const INDIA_BANDS: Bands = [
  [50, 'Good'],
  [100, 'Satisfactory'],
  [200, 'Moderate'],
  [300, 'Poor'],
  [400, 'Very poor'],
  [Infinity, 'Severe'],
];

/** CPCB (2014) breakpoints: `[concentration in µg/m³, sub-index]`. */
const INDIA_PM25: readonly (readonly [number, number])[] = [
  [0, 0],
  [30, 50],
  [60, 100],
  [90, 200],
  [120, 300],
  [250, 400],
  [380, 500],
];
const INDIA_PM10: readonly (readonly [number, number])[] = [
  [0, 0],
  [50, 50],
  [100, 100],
  [250, 200],
  [350, 300],
  [430, 400],
  [510, 500],
];
const INDIA_MAX = 500;

function subIndex(concentration: number, breakpoints: readonly (readonly [number, number])[]): number {
  for (let i = 1; i < breakpoints.length; i++) {
    const [lowC, lowI] = breakpoints[i - 1];
    const [highC, highI] = breakpoints[i];
    if (concentration <= highC) {
      return lowI + ((concentration - lowC) * (highI - lowI)) / (highC - lowC);
    }
  }
  return INDIA_MAX;
}

/**
 * India NAQI from PM2.5 and PM10 only: the higher of the two sub-indices.
 * The official index uses 24-hour means of up to 8 pollutants, so this is an estimate.
 */
export function indiaAqi(air: AirQuality): number {
  return Math.round(Math.max(subIndex(air.pm25, INDIA_PM25), subIndex(air.pm10, INDIA_PM10)));
}

const SCALES: Record<AqiScale, { name: string; bands: Bands; elevatedAbove: number; value: (air: AirQuality) => number }> = {
  us: { name: 'US AQI', bands: US_BANDS, elevatedAbove: 100, value: (air) => Math.round(air.usAqi) },
  eu: { name: 'EU AQI', bands: EU_BANDS, elevatedAbove: 60, value: (air) => Math.round(air.europeanAqi) },
  india: { name: 'India AQI', bands: INDIA_BANDS, elevatedAbove: 200, value: indiaAqi },
};

export function aqiReading(air: AirQuality, scale: AqiScale): AqiReading {
  const { name, bands, elevatedAbove, value: valueOf } = SCALES[scale];
  const value = valueOf(air);
  const label = bands.find(([limit]) => value <= limit)?.[1] ?? '';
  return { value, label, elevated: value > elevatedAbove, scaleName: name };
}

/** WHO UV index categories. */
export function uvCategory(uvIndex: number): ScaleReading {
  const uv = Math.round(uvIndex);
  if (uv <= 2) return { label: 'Low', elevated: false };
  if (uv <= 5) return { label: 'Moderate', elevated: false };
  if (uv <= 7) return { label: 'High', elevated: true };
  if (uv <= 10) return { label: 'Very high', elevated: true };
  return { label: 'Extreme', elevated: true };
}

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function cardinalDirection(degrees: number): string {
  return CARDINALS[Math.round(degrees / 45) % 8];
}
