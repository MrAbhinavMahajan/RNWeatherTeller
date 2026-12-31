import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { typeScale } from './tokens';

type HeightClass = 'compact' | 'standard' | 'tall';

/** Phones fill the width. On a tablet or an open foldable, content stays in a centred column. */
export const MAX_CONTENT_WIDTH = 480;
const COMPACT_BELOW = 700;
const TALL_FROM = 860;

/** Share of the window height above the temperature. The sun and moon move there. */
const HEADER_SHARE: Record<HeightClass, number> = { compact: 0.24, standard: 0.3, tall: 0.32 };
const COMPACT_HERO = { ...typeScale.hero, fontSize: 80, lineHeight: 88 };
/** City name, clock and the radius of the sun. The arc stays below them. */
const TITLE_BLOCK = 124;

export interface ResponsiveLayout {
  heightClass: HeightClass;
  contentWidth: number;
  /** Height of the first screen, between the safe areas. */
  stageHeight: number;
  headerHeight: number;
  hero: { fontSize: number; lineHeight: number };
  /** Vertical range of the sun and moon, from the top of the window. */
  arc: { bottom: number; rise: number };
}

export function layoutFor(
  window: { width: number; height: number },
  insets: Pick<EdgeInsets, 'top' | 'bottom'>,
): ResponsiveLayout {
  const { width, height } = window;
  const heightClass =
    height < COMPACT_BELOW ? 'compact' : height >= TALL_FROM ? 'tall' : 'standard';
  const headerHeight = Math.round(height * HEADER_SHARE[heightClass]);

  return {
    heightClass,
    contentWidth: Math.min(width, MAX_CONTENT_WIDTH),
    stageHeight: height - insets.top - insets.bottom,
    headerHeight,
    hero: heightClass === 'compact' ? COMPACT_HERO : typeScale.hero,
    arc: { bottom: insets.top + headerHeight, rise: headerHeight - TITLE_BLOCK },
  };
}

export function useResponsiveLayout(): ResponsiveLayout {
  return layoutFor(useWindowDimensions(), useSafeAreaInsets());
}
