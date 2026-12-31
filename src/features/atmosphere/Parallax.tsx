import {
  SensorType,
  useAnimatedReaction,
  useAnimatedSensor,
  type SharedValue,
} from 'react-native-reanimated';

const INTERVAL_MS = 33;
const POINTS_PER_RADIAN = 26;
/** The share of the offset that stays after each reading. The sky returns to rest in about 1 s. */
const DAMPING = 0.94;
const LIMIT = 14;

export interface Offset {
  x: number;
  y: number;
}

/** Reads the gyroscope at 30 Hz while it is mounted, on the UI thread. It draws nothing. */
export function Parallax({ offset }: { offset: SharedValue<Offset> }) {
  const gyroscope = useAnimatedSensor(SensorType.GYROSCOPE, { interval: INTERVAL_MS });

  useAnimatedReaction(
    () => gyroscope.sensor.get(),
    (rate) => {
      const step = (INTERVAL_MS / 1000) * POINTS_PER_RADIAN;
      const next = (value: number, speed: number) =>
        Math.min(LIMIT, Math.max(-LIMIT, (value + speed * step) * DAMPING));
      const { x, y } = offset.get();
      offset.set({ x: next(x, rate.y), y: next(y, rate.x) });
    },
  );
  return null;
}
