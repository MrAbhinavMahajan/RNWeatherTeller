import type { Settings } from '@core/domain/settings';
import type { HourlyPoint, WeatherSnapshot } from '@core/domain/weather';

import { snapshotAt } from './forecastAt';
import { isWet, severeKind } from './humanSummary';
import { describeNowcast } from './rainNowcast';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const RAIN_LEAD_MS = 30 * MINUTE_MS;
const SEVERE_LEAD_MS = 60 * MINUTE_MS;
const RAIN_WITHIN_MS = 12 * HOUR_MS;
const SEVERE_WITHIN_MS = 24 * HOUR_MS;
const LIKELY_PCT = 60;
/** The least time between two alerts of one kind. */
const QUIET_MS = 6 * HOUR_MS;
/** A severe alert this near to the rain also covers the rain. */
const SAME_EVENT_MS = 3 * HOUR_MS;
/** No rain alert between 22:00 and 07:00 on the device clock. */
const NIGHT = { from: 22, to: 7 };

/** One slot holds one pending notification. A new plan replaces what is in the slot. */
export const ALERT_SLOTS = ['morning.0', 'morning.1', 'morning.2', 'rain', 'severe'] as const;
type AlertSlot = (typeof ALERT_SLOTS)[number];
const MORNING_SLOTS = ['morning.0', 'morning.1', 'morning.2'] as const;

export interface PlannedAlert {
  slot: AlertSlot;
  kind: 'morning' | 'rain' | 'storm' | 'wind';
  /** When to show it. Equal to `now` for an event that is very near. */
  at: number;
  /** When the weather starts. */
  eventAt: number;
}

/** When the last alert in each slot was planned for. A time in the past means that it was shown. */
export type AlertTimes = Partial<Record<AlertSlot, number>>;

/** First forecast hour, within a limit, where the condition starts. */
function startOf(
  hourly: HourlyPoint[],
  now: number,
  withinMs: number,
  matches: (hour: HourlyPoint) => boolean,
): HourlyPoint | undefined {
  return hourly.find((hour) => hour.time > now && hour.time <= now + withinMs && matches(hour));
}

function rainStart({ current, hourly, nowcast }: WeatherSnapshot, now: number): number | null {
  const next = describeNowcast(nowcast);
  if (isWet(current.condition) || (next.active && next.key !== 'rain.startsIn')) return null;
  if (next.key === 'rain.startsIn') return current.time + next.count * MINUTE_MS;
  const hour = startOf(
    hourly,
    now,
    RAIN_WITHIN_MS,
    (point) => isWet(point.condition) && point.precipProbabilityPct >= LIKELY_PCT,
  );
  return hour?.time ?? null;
}

function nextMornings(now: number, time: string): number[] {
  const [hours = 7, minutes = 0] = time.split(':').map(Number);
  return Array.from({ length: MORNING_SLOTS.length + 1 }, (_, day) => {
    const date = new Date(now);
    date.setDate(date.getDate() + day);
    date.setHours(hours, minutes, 0, 0);
    return date.getTime();
  }).filter((at) => at > now);
}

/** All alerts that the forecast calls for now. It replaces the previous plan completely. */
export function planAlerts(
  snapshot: WeatherSnapshot,
  settings: Settings['notifications'],
  now: number,
  last: AlertTimes,
): PlannedAlert[] {
  const plan: PlannedAlert[] = [];
  const isQuiet = (slot: AlertSlot, at: number) => {
    const shownAt = last[slot];
    return shownAt !== undefined && shownAt <= now && at < shownAt + QUIET_MS;
  };

  if (settings.morningBriefing) {
    const mornings = nextMornings(now, settings.morningTime).filter((at) =>
      snapshotAt(snapshot, at),
    );
    MORNING_SLOTS.forEach((slot, index) => {
      const at = mornings[index];
      if (at !== undefined) plan.push({ slot, kind: 'morning', at, eventAt: at });
    });
  }

  const severe = severeKind(snapshot.current)
    ? undefined
    : startOf(snapshot.hourly, now, SEVERE_WITHIN_MS, (hour) => severeKind(hour) !== null);
  const severeType = severe && severeKind(severe);
  if (settings.severeAlerts && severe && severeType) {
    const at = Math.max(now, severe.time - SEVERE_LEAD_MS);
    if (!isQuiet('severe', at))
      plan.push({ slot: 'severe', kind: severeType, at, eventAt: severe.time });
  }

  const rainAt = rainStart(snapshot, now);
  if (settings.rainAlerts && rainAt !== null && rainAt > now) {
    const at = Math.max(now, rainAt - RAIN_LEAD_MS);
    const hour = new Date(at).getHours();
    const night = hour >= NIGHT.from || hour < NIGHT.to;
    const covered =
      settings.severeAlerts && severe && Math.abs(severe.time - rainAt) < SAME_EVENT_MS;
    if (!night && !covered && !isQuiet('rain', at)) {
      plan.push({ slot: 'rain', kind: 'rain', at, eventAt: rainAt });
    }
  }
  return plan;
}
