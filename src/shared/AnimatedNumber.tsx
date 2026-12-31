import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { digitOffset } from '@core/engines/odometer';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const PLACES = [100, 10, 1];
const ROLL_MS = 260;
/** Large digits that grow with the full system text size do not fit on a phone. */
const MAX_FONT_SCALE = 1.2;

type NumberStyle = StyleProp<AnimatedStyle<StyleProp<TextStyle>>>;

interface DigitProps {
  digit: number;
  position: SharedValue<number>;
  style: NumberStyle;
}

function Digit({ digit, position, style }: DigitProps) {
  const rolled = useAnimatedStyle(() => {
    const offset = digitOffset(digit, position.get());
    return {
      opacity: Math.max(0, 1 - Math.abs(offset)),
      transform: [{ translateY: `${offset * 100}%` }],
    };
  });
  return (
    <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[style, styles.digit, rolled]}>
      {digit}
    </Animated.Text>
  );
}

function Column({
  value,
  place,
  style,
}: {
  value: SharedValue<number>;
  place: number;
  style: NumberStyle;
}) {
  const position = useDerivedValue(() =>
    withTiming(Math.floor(Math.abs(value.get()) / place), { duration: ROLL_MS }),
  );
  const leading = useAnimatedStyle(() => ({
    display: place > 1 && Math.abs(value.get()) < place ? 'none' : 'flex',
  }));

  return (
    <Animated.View style={[styles.column, leading]}>
      {/* Gives the column the size of one digit. */}
      <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[style, styles.sizer]}>
        0
      </Animated.Text>
      {DIGITS.map((digit) => (
        <Digit key={digit} digit={digit} position={position} style={style} />
      ))}
    </Animated.View>
  );
}

interface AnimatedNumberProps {
  /** A whole number from -999 to 999. The digits roll on the UI thread, with no React render. */
  value: SharedValue<number>;
  suffix: string;
  accessibilityLabel: string;
  style: NumberStyle;
}

export function AnimatedNumber({ value, suffix, accessibilityLabel, style }: AnimatedNumberProps) {
  const minus = useAnimatedStyle(() => ({ display: value.get() < 0 ? 'flex' : 'none' }));

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}
    >
      <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[style, minus]}>
        −
      </Animated.Text>
      {PLACES.map((place) => (
        <Column key={place} value={value} place={place} style={style} />
      ))}
      <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={style}>
        {suffix}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // A number reads left to right in Arabic too.
  row: { flexDirection: 'row', direction: 'ltr', alignSelf: 'flex-start' },
  column: { overflow: 'hidden' },
  sizer: { opacity: 0 },
  digit: { position: 'absolute', top: 0, start: 0 },
});
