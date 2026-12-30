import type { ClockFormat } from '@/core/domain/preferences';
import type { ConditionKind, HourlyPoint, WeatherSnapshot } from '@/core/domain/weather';

import { formatLocalHour, hoursBetween } from './timezone';

export type SummaryPriority = 'severe' | 'rain' | 'heat' | 'wind' | 'pleasant';

export interface HumanSummary {
  priority: SummaryPriority;
  text: string;
}

const LOOKAHEAD_HOURS = 6;
const WET: readonly ConditionKind[] = ['drizzle', 'rain', 'thunderstorm'];

const SKY_WORD: Record<ConditionKind, string> = {
  clear: 'clear',
  partlyCloudy: 'partly cloudy',
  overcast: 'overcast',
  fog: 'foggy',
  drizzle: 'drizzly',
  rain: 'rainy',
  snow: 'snowy',
  thunderstorm: 'stormy',
};

function temperatureWord(apparentC: number): string {
  if (apparentC <= 0) return 'Freezing';
  if (apparentC <= 10) return 'Cold';
  if (apparentC <= 17) return 'Cool';
  if (apparentC <= 24) return 'Mild';
  if (apparentC <= 30) return 'Warm';
  return 'Hot';
}

export function buildHumanSummary(snapshot: WeatherSnapshot, clock: ClockFormat): HumanSummary {
  const { current, hourly, utcOffsetSeconds } = snapshot;
  const upcoming = hourly.filter((point) => {
    const hours = hoursBetween(current.time, point.time);
    return hours > 0 && hours <= LOOKAHEAD_HOURS;
  });
  const hourOf = (point: HourlyPoint) => formatLocalHour(point.time, utcOffsetSeconds, clock);
  const feel = temperatureWord(current.apparentC);

  if (current.condition === 'thunderstorm') {
    return { priority: 'severe', text: 'Thunderstorm now. Stay indoors.' };
  }
  const storm = upcoming.find((point) => point.condition === 'thunderstorm');
  if (storm) {
    return {
      priority: 'severe',
      text: `Thunderstorm around ${hourOf(storm)}. Plan to be indoors.`,
    };
  }
  if (current.windKph >= 70) {
    return { priority: 'severe', text: 'Dangerous wind. Secure loose items.' };
  }

  if (current.condition === 'snow') {
    return { priority: 'rain', text: `${feel} & snowy. Wear warm, waterproof layers.` };
  }
  if (WET.includes(current.condition)) {
    return { priority: 'rain', text: `${feel} & ${SKY_WORD[current.condition]}. Take an umbrella.` };
  }
  const rain = upcoming.find(
    (point) => point.precipProbabilityPct >= 50 || WET.includes(point.condition),
  );
  if (rain) {
    return {
      priority: 'rain',
      text: `${feel} & ${SKY_WORD[current.condition]}. Rain likely around ${hourOf(rain)}—grab a light shell.`,
    };
  }

  if (current.apparentC >= 35) {
    return { priority: 'heat', text: 'Very hot. Stay in shade and drink water.' };
  }
  if (current.uvIndex >= 8) {
    return { priority: 'heat', text: `${feel} & ${SKY_WORD[current.condition]}. UV is very high—use sunscreen.` };
  }
  if (current.apparentC <= 0) {
    return { priority: 'heat', text: 'Freezing. Wear insulated layers.' };
  }

  if (current.windKph >= 30) {
    return { priority: 'wind', text: `${feel} & windy. A wind layer helps.` };
  }

  const second = current.windKph >= 20 ? 'breezy' : SKY_WORD[current.condition];
  return { priority: 'pleasant', text: `${feel} & ${second}.` };
}
