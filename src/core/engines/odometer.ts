/**
 * Distance of a digit from the window of an odometer column: 0 = in the window, 1 = one row below.
 * `position` counts without a limit (29, 30, 31), so 9 rolls to 0 in one step and not back through 8.
 */
export function digitOffset(digit: number, position: number): number {
  'worklet';
  const distance = (((digit - position) % 10) + 10) % 10;
  return distance > 5 ? distance - 10 : distance;
}
