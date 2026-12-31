const ACCENTS: Record<string, string> = {
  a: 'ä',
  b: 'ƀ',
  c: 'ç',
  d: 'đ',
  e: 'ë',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'ï',
  j: 'ĵ',
  k: 'ķ',
  l: 'ĺ',
  m: 'ɱ',
  n: 'ñ',
  o: 'ö',
  p: 'þ',
  q: 'ɋ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'ü',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ÿ',
  z: 'ž',
  A: 'Ä',
  B: 'Ɓ',
  C: 'Ç',
  D: 'Đ',
  E: 'Ë',
  F: 'Ƒ',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Ï',
  J: 'Ĵ',
  K: 'Ķ',
  L: 'Ĺ',
  M: 'Ṁ',
  N: 'Ñ',
  O: 'Ö',
  P: 'Þ',
  Q: 'Ɋ',
  R: 'Ŕ',
  S: 'Š',
  T: 'Ţ',
  U: 'Ü',
  V: 'Ṽ',
  W: 'Ŵ',
  X: 'Ẋ',
  Y: 'Ÿ',
  Z: 'Ž',
};
const EXPANSION = 0.35;
const PLACEHOLDER = /({{.*?}})/;

/** Accents and lengthens a string by 35%, and keeps its placeholders. For layout tests only. */
export function pseudoText(text: string): string {
  const parts = text.split(PLACEHOLDER);
  const visible = parts.filter((part) => !PLACEHOLDER.test(part)).join('').length;
  const accented = parts
    .map((part) =>
      PLACEHOLDER.test(part)
        ? part
        : part.replace(/[a-z]/gi, (letter) => ACCENTS[letter] ?? letter),
    )
    .join('');
  return `[!! ${accented}${'~'.repeat(Math.ceil(visible * EXPANSION))} !!]`;
}

type Strings<T> = { [K in keyof T]: T[K] extends string ? string : Strings<T[K]> };

export function pseudoDictionary<T extends object>(dictionary: T): Strings<T> {
  return Object.fromEntries(
    Object.entries(dictionary).map(([key, value]) => [
      key,
      typeof value === 'string' ? pseudoText(value) : pseudoDictionary(value),
    ]),
  ) as Strings<T>;
}
