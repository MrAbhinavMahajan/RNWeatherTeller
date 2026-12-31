type UvBandKey = `uv.${'low' | 'moderate' | 'high' | 'veryHigh' | 'extreme'}`;
type DirectionKey = `wind.direction.${'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'}`;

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
  return `wind.direction.${DIRECTIONS[Math.round(degrees / 45) % 8] ?? 'N'}`;
}
