import { useEffect } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useType } from '@core/i18n/typography';
import { radius, sheet, spacing, tabularNums } from '@core/theme/tokens';

export interface Option<T extends string> {
  value: T;
  label: string;
  /** A second line. Only `OptionSheet` shows it. */
  detail?: string;
}

interface SegmentedControlProps<T extends string> {
  /** 2 to 4 options. */
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

const SLIDE_MS = 180;
const INSET = 2;
/** `translateX` is a physical axis. It does not mirror in a right-to-left layout. */
const DIRECTION = I18nManager.isRTL ? -1 : 1;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const type = useType();
  const selected = options.findIndex((option) => option.value === value);
  const trackWidth = useSharedValue(0);
  const position = useSharedValue(selected);

  useEffect(() => {
    position.set(withTiming(selected, { duration: SLIDE_MS }));
  }, [position, selected]);

  const thumb = useAnimatedStyle(() => {
    const segment = trackWidth.get() / options.length;
    return {
      width: segment - 2 * INSET,
      transform: [{ translateX: DIRECTION * position.get() * segment }],
    };
  });

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => trackWidth.set(event.nativeEvent.layout.width)}
      style={styles.track}
    >
      <Animated.View style={[styles.thumb, thumb]} />
      {options.map((option, index) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityState={{ selected: index === selected }}
          onPress={() => onChange(option.value)}
          style={styles.segment}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              type.label,
              tabularNums,
              index === selected ? styles.selectedText : styles.text,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    minHeight: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: sheet.field,
  },
  thumb: {
    position: 'absolute',
    top: INSET,
    bottom: INSET,
    start: INSET,
    borderRadius: radius.pill,
    backgroundColor: sheet.ink,
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xs },
  text: { color: sheet.ink },
  selectedText: { color: sheet.surface },
});
