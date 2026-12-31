import { layoutFor } from '../responsive';

const phone = { top: 59, bottom: 34 };
const none = { top: 0, bottom: 0 };

describe('layoutFor', () => {
  it.each([
    [360, 640, 'compact', 360],
    [390, 699, 'compact', 390],
    [390, 700, 'standard', 390],
    [390, 859, 'standard', 390],
    [430, 860, 'tall', 430],
    [430, 932, 'tall', 430],
    [768, 1024, 'tall', 480],
  ] as const)('%i×%i is %s, with content %i wide', (width, height, heightClass, contentWidth) => {
    expect(layoutFor({ width, height }, none)).toMatchObject({ heightClass, contentWidth });
  });

  it('fits the first screen between the safe areas', () => {
    expect(layoutFor({ width: 393, height: 852 }, phone).stageHeight).toBe(852 - 59 - 34);
  });

  it('uses a smaller temperature on a compact screen only', () => {
    const sizes = [640, 844, 932].map(
      (height) => layoutFor({ width: 390, height }, none).hero.fontSize,
    );
    expect(sizes).toEqual([80, 96, 96]);
  });

  it('keeps the arc inside the header, below the city name', () => {
    for (const height of [640, 699, 700, 859, 860, 932, 1024]) {
      const { arc, headerHeight } = layoutFor({ width: 390, height }, phone);
      expect(arc.bottom).toBe(phone.top + headerHeight);
      expect(arc.rise).toBeGreaterThan(0);
    }
  });
});
