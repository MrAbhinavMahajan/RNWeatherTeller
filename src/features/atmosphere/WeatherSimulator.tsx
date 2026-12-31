import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SKY_SCENES } from '@core/theme/atmosphere';
import { radius, sheet, spacing, typeScale } from '@core/theme/tokens';

import { useSimulator } from './simulatorStore';

/** Shows any scene over the real weather. Development only, so its text is not translated. */
export function WeatherSimulator() {
  const scene = useSimulator((state) => state.scene);
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.bar, { bottom: insets.bottom + spacing.xs }]}
      contentContainerStyle={styles.content}
    >
      {[null, ...SKY_SCENES].map((option) => (
        <Pressable
          key={option ?? 'live'}
          accessibilityRole="button"
          onPress={() => useSimulator.setState({ scene: option })}
          style={[styles.pill, option === scene && styles.selected]}
        >
          <Text style={[typeScale.label, option === scene ? styles.selectedText : styles.text]}>
            {option ?? 'live'}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', start: 0, end: 0, flexGrow: 0 },
  content: { gap: spacing.xs, paddingHorizontal: spacing.sm },
  pill: {
    minHeight: spacing.xl,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: sheet.surface,
  },
  selected: { backgroundColor: sheet.ink },
  text: { color: sheet.ink },
  selectedText: { color: sheet.surface },
});
