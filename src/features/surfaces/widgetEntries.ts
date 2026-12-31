import type { TFunction } from 'i18next';

import type { WeatherSnapshot } from '@core/domain/weather';
import { dayOf, snapshotAt } from '@core/engines/forecastAt';
import { buildHumanSummary } from '@core/engines/humanSummary';
import { buildSkyTimeline, sampleSky } from '@core/engines/skyTimeline';
import { formatHour } from '@core/i18n/formatters';
import { summaryText } from '@core/i18n/weatherText';
import type { WeatherFormat } from '@core/settings/useFormattedWeather';
import { mixRgb, SCRIM_RGB, TEXT_RGB, toHex, type Rgb } from '@core/theme/contrast';

const NEXT_HOURS = 5;

/** Final text and colours. The widget runs outside the app, with no access to settings or i18n. */
export interface WidgetProps {
  city: string;
  temperature: string;
  highLow: string;
  summary: string;
  hours: { time: string; temperature: string }[];
  /** The sky at that hour, with the scrim that gives `ink` AA contrast. */
  top: string;
  bottom: string;
  ink: string;
}

/** One entry for now, and one for each of the next 24 hours. WidgetKit changes them on time. */
export function widgetEntries(
  city: string,
  snapshot: WeatherSnapshot,
  t: TFunction,
  format: WeatherFormat,
): { date: Date; props: WidgetProps }[] {
  const clock = format.clock(snapshot.timeZone);
  const timeline = buildSkyTimeline(snapshot);
  const degrees = (celsius: number) => `${format.temperature(celsius)}°`;

  return timeline.frames.flatMap(({ time }, index) => {
    const moment = snapshotAt(snapshot, time);
    if (!moment) return [];
    const day = dayOf(snapshot.daily, time);
    const { stops, polarity, scrimAlpha } = sampleSky(timeline, index);
    const background = (stop: Rgb) => toHex(mixRgb(stop, SCRIM_RGB[polarity], scrimAlpha));

    return {
      date: new Date(time),
      props: {
        city,
        temperature: degrees(moment.current.temperatureC),
        highLow: day
          ? t('hero.highLow', {
              high: format.temperature(day.maxC),
              low: format.temperature(day.minC),
            })
          : '',
        summary: summaryText(t, buildHumanSummary(moment), clock),
        hours: snapshot.hourly
          .filter((hour) => hour.time > time)
          .slice(0, NEXT_HOURS)
          .map((hour) => ({
            time: formatHour(hour.time, clock),
            temperature: degrees(hour.temperatureC),
          })),
        top: background(stops[0]),
        bottom: background(stops[4]),
        ink: toHex(TEXT_RGB[polarity]),
      },
    };
  });
}
