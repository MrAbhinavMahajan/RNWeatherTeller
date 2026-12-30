import type { AqiStandard } from '@/core/domain/settings';
import type { AirQuality } from '@/core/domain/weather';

export type AqiBandKey = `aqi.band.${
  | 'good'
  | 'fair'
  | 'satisfactory'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'veryUnhealthy'
  | 'hazardous'
  | 'poor'
  | 'veryPoor'
  | 'extremelyPoor'
  | 'severe'}`;
export type UvBandKey = `uv.${'low' | 'moderate' | 'high' | 'veryHigh' | 'extreme'}`;
export type DirectionKey = `wind.direction.${'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'}`;

export interface AqiReading {
  value: number;
  /** Translation key of the band name. */
  band: AqiBandKey;
  /** True when the level calls for action. */
  elevated: boolean;
}

/** `[upper limit of the index band, band key]`, in ascending order. */
type Bands = readonly (readonly [number, AqiBandKey])[];

const US_BANDS: Bands = [
  [50, 'aqi.band.good'],
  [100, 'aqi.band.moderate'],
  [150, 'aqi.band.sensitive'],
  [200, 'aqi.band.unhealthy'],
  [300, 'aqi.band.veryUnhealthy'],
  [Infinity, 'aqi.band.hazardous'],
];
const EU_BANDS: Bands = [
  [20, 'aqi.band.good'],
  [40, 'aqi.band.fair'],
  [60, 'aqi.band.moderate'],
  [80, 'aqi.band.poor'],
  [100, 'aqi.band.veryPoor'],
  [Infinity, 'aqi.band.extremelyPoor'],
];
const INDIA_BANDS: Bands = [
  [50, 'aqi.band.good'],
  [100, 'aqi.band.satisfactory'],
  [200, 'aqi.band.moderate'],
  [300, 'aqi.band.poor'],
  [400, 'aqi.band.veryPoor'],
  [Infinity, 'aqi.band.severe'],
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

const STANDARDS: Record<AqiStandard, { bands: Bands; elevatedAbove: number; value: (air: AirQuality) => number }> = {
  us_epa: { bands: US_BANDS, elevatedAbove: 100, value: (air) => Math.round(air.usAqi) },
  eu_eaqi: { bands: EU_BANDS, elevatedAbove: 60, value: (air) => Math.round(air.europeanAqi) },
  in_naqi: { bands: INDIA_BANDS, elevatedAbove: 200, value: indiaAqi },
};

export function aqiReading(air: AirQuality, standard: AqiStandard): AqiReading {
  const { bands, elevatedAbove, value: valueOf } = STANDARDS[standard];
  const value = valueOf(air);
  const [, band] = bands.find(([limit]) => value <= limit) ?? bands[bands.length - 1];
  return { value, band, elevated: value > elevatedAbove };
}

/** WHO UV index categories. `elevated` starts at "high". */
export function uvReading(uvIndex: number): { band: UvBandKey; elevated: boolean } {
  const uv = Math.round(uvIndex);
  if (uv <= 2) return { band: 'uv.low', elevated: false };
  if (uv <= 5) return { band: 'uv.moderate', elevated: false };
  if (uv <= 7) return { band: 'uv.high', elevated: true };
  if (uv <= 10) return { band: 'uv.veryHigh', elevated: true };
  return { band: 'uv.extreme', elevated: true };
}

const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function cardinalDirection(degrees: number): DirectionKey {
  return `wind.direction.${DIRECTIONS[Math.round(degrees / 45) % 8]}`;
}
