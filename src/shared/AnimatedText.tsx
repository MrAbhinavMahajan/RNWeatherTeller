import { StyleSheet, TextInput, type StyleProp, type TextStyle } from 'react-native';
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

interface AnimatedTextProps {
  /** Updates on the UI thread, with no React render. */
  text: SharedValue<string>;
  /** The value of `text` at mount. */
  initialText: string;
  style?: StyleProp<AnimatedStyle<TextStyle>>;
}

export function AnimatedText({ text, initialText, style }: AnimatedTextProps) {
  return (
    <AnimatedTextInput
      text={text}
      defaultValue={initialText}
      editable={false}
      pointerEvents="none"
      accessibilityRole="text"
      style={[styles.reset, style]}
    />
  );
}

const styles = StyleSheet.create({
  reset: { padding: 0, includeFontPadding: false },
});
