import type { ConditionKind, WeatherPoint, WeatherSnapshot } from '@core/domain/weather';

import { hoursBetween } from './timezone';

type FeelKey = `feel.${'freezing' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot'}`;
type SkyKey = `sky.${ConditionKind}`;

/**
 * A translation key with its raw parameters. This engine holds no user text.
 * `feel` and `sky` are translation keys. `time` is epoch ms, for the city clock.
 */
export type HumanSummary =
  | { priority: 'severe'; key: 'summary.thunderstormNow' | 'summary.dangerousWind' }
  | { priority: 'severe'; key: 'summary.thunderstormAt'; time: number }
  | { priority: 'rain'; key: 'summary.snowNow'; feel: FeelKey }
  | { priority: 'rain'; key: 'summary.rainNow'; feel: FeelKey; sky: SkyKey }
  | { priority: 'rain'; key: 'summary.rainSoon'; feel: FeelKey; sky: SkyKey; time: number }
  | { priority: 'heat'; key: 'summary.veryHot' | 'summary.freezing' }
  | { priority: 'heat'; key: 'summary.uvHigh'; feel: FeelKey; sky: SkyKey }
  | { priority: 'wind'; key: 'summary.windy'; feel: FeelKey }
  | { priority: 'pleasant'; key: 'summary.breezy'; feel: FeelKey }
  | { priority: 'pleasant'; key: 'summary.calm'; feel: FeelKey; sky: SkyKey };

const LOOKAHEAD_HOURS = 6;
const WET: readonly ConditionKind[] = ['drizzle', 'rain', 'thunderstorm'];
const DANGEROUS_WIND_KPH = 70;

export function isWet(condition: ConditionKind): boolean {
  return WET.includes(condition);
}

export function severeKind({ condition, windKph }: WeatherPoint): 'storm' | 'wind' | null {
  if (condition === 'thunderstorm') return 'storm';
  return windKph >= DANGEROUS_WIND_KPH ? 'wind' : null;
}

function feelOf(apparentC: number): FeelKey {
  if (apparentC <= 0) return 'feel.freezing';
  if (apparentC <= 10) return 'feel.cold';
  if (apparentC <= 17) return 'feel.cool';
  if (apparentC <= 24) return 'feel.mild';
  if (apparentC <= 30) return 'feel.warm';
  return 'feel.hot';
}

/** Priority: Severe > Rain > Heat/UV > Wind > Pleasant. */
export function buildHumanSummary(snapshot: WeatherSnapshot): HumanSummary {
  const { current, hourly } = snapshot;
  const upcoming = hourly.filter((point) => {
    const hours = hoursBetween(current.time, point.time);
    return hours > 0 && hours <= LOOKAHEAD_HOURS;
  });
  const feel = feelOf(current.apparentC);
  const sky: SkyKey = `sky.${current.condition}`;

  if (current.condition === 'thunderstorm')
    return { priority: 'severe', key: 'summary.thunderstormNow' };
  const storm = upcoming.find((point) => point.condition === 'thunderstorm');
  if (storm) return { priority: 'severe', key: 'summary.thunderstormAt', time: storm.time };
  if (current.windKph >= DANGEROUS_WIND_KPH)
    return { priority: 'severe', key: 'summary.dangerousWind' };

  if (current.condition === 'snow') return { priority: 'rain', key: 'summary.snowNow', feel };
  if (isWet(current.condition)) return { priority: 'rain', key: 'summary.rainNow', feel, sky };
  const rain = upcoming.find((point) => point.precipProbabilityPct >= 50 || isWet(point.condition));
  if (rain) return { priority: 'rain', key: 'summary.rainSoon', feel, sky, time: rain.time };

  if (current.apparentC >= 35) return { priority: 'heat', key: 'summary.veryHot' };
  if (current.uvIndex >= 8) return { priority: 'heat', key: 'summary.uvHigh', feel, sky };
  if (current.apparentC <= 0) return { priority: 'heat', key: 'summary.freezing' };

  if (current.windKph >= 30) return { priority: 'wind', key: 'summary.windy', feel };
  if (current.windKph >= 20) return { priority: 'pleasant', key: 'summary.breezy', feel };
  return { priority: 'pleasant', key: 'summary.calm', feel, sky };
}
