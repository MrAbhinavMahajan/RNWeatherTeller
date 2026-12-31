import type { AqiStandard, LifestyleLens } from '@core/domain/settings';
import type { WeatherSnapshot } from '@core/domain/weather';

import { aqiReading } from './aqiMapper';
import { describeNowcast } from './rainNowcast';
import { uvReading } from './scales';
import { msToGoldenHour, sunEvents } from './sun';

export type BentoCardId = 'rain' | 'airQuality' | 'uv' | 'sun' | 'wind' | 'sevenDay';

const WINDY_KPH = 30;

/** Score that a lens adds to the cards that matter for its activity. */
const LENS_BONUS: Record<LifestyleLens, Partial<Record<BentoCardId, number>>> = {
  general: {},
  runner: { airQuality: 30, uv: 30 },
  commuter: { rain: 35, wind: 25 },
  photographer: { sun: 50 },
};

/** Card order, most relevant first. A card with no data is left out. */
export function rankBentoCards(
  snapshot: WeatherSnapshot,
  lens: LifestyleLens,
  aqiStandard: AqiStandard,
): BentoCardId[] {
  const { current, airQuality, nowcast, daily } = snapshot;

  // The order here decides a tie.
  const scores: [BentoCardId, number][] = [];
  if (nowcast.length > 0) scores.push(['rain', describeNowcast(nowcast).active ? 100 : 20]);
  scores.push(
    ['uv', !current.isDay ? 5 : uvReading(current.uvIndex).elevated ? 85 : 25],
    ['sun', msToGoldenHour(current.time, sunEvents(daily)) === null ? 35 : 80],
    ['wind', current.windKph >= WINDY_KPH ? 70 : 30],
    ['sevenDay', 50],
  );
  if (airQuality) {
    scores.push(['airQuality', aqiReading(airQuality, aqiStandard).elevated ? 90 : 40]);
  }
  const bonus = LENS_BONUS[lens];
  return scores
    .map(([id, score]): [BentoCardId, number] => [id, score + (bonus[id] ?? 0)])
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}
