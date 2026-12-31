import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useType } from '@core/i18n/typography';
import { spacing, tabularNums } from '@core/theme/tokens';

/** Without the top safe area. */
export const COLLAPSED_HEIGHT = spacing.xl;
const MAX_FONT_SCALE = 1.3;

interface CollapsedHeaderProps {
  cityName: string;
  temperature: string;
  /** 0 = the hero is in view, 1 = it scrolled away. */
  collapse: SharedValue<number>;
  /** The top of the sky behind the hero, so that the bar has no visible edge. */
  background: string;
  color: AnimatedStyle<TextStyle>;
  width: number;
  onPressCity: () => void;
}

/** The hero in one line. It stays at the top while the cards scroll below it. */
export function CollapsedHeader({
  cityName,
  temperature,
  collapse,
  background,
  color,
  width,
  onPressCity,
}: CollapsedHeaderProps) {
  const type = useType();
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  // `display` also takes the hidden bar out of touch and the screen reader.
  const shown = useAnimatedStyle(() => ({
    opacity: collapse.get(),
    display: collapse.get() > 0 ? 'flex' : 'none',
  }));

  return (
    <Animated.View style={[styles.bar, { paddingTop: top, backgroundColor: background }, shown]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('hero.openCities', { city: cityName })} ${temperature}`}
        onPress={onPressCity}
        style={[styles.row, { width }]}
      >
        <Animated.Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[type.body, styles.city, color]}
        >
          {cityName}
        </Animated.Text>
        <Animated.Text
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[type.body, tabularNums, color]}
        >
          {temperature}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, start: 0, end: 0, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: COLLAPSED_HEIGHT,
    paddingHorizontal: spacing.md,
  },
  city: { flexShrink: 1 },
});
