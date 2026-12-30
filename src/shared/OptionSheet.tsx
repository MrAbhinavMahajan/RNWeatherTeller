import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, sheet, spacing, type } from '@/core/theme/tokens';

import type { Option } from './SegmentedControl';

interface OptionSheetProps<T extends string> {
  visible: boolean;
  title: string;
  options: readonly Option<T>[];
  value: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

/** A bottom sheet with one choice from a list. A tap on an option selects it and closes the sheet. */
export function OptionSheet<T extends string>({ visible, title, options, value, onSelect, onClose }: OptionSheetProps<T>) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onClose} style={styles.backdrop} />
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.panel}>
        <Text style={[styles.title, styles.text]}>{title}</Text>
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: option.value === value }}
            onPress={() => {
              onSelect(option.value);
              onClose();
            }}
            style={styles.row}>
            <Text style={[type.body, styles.text, styles.label]}>{option.label}</Text>
            {option.value === value && <Text style={[type.body, styles.text]}>✓</Text>}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  panel: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopStartRadius: radius.card,
    borderTopEndRadius: radius.card,
    backgroundColor: sheet.raised,
  },
  title: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: spacing.xl + spacing.xs },
  label: { flex: 1 },
  text: { color: sheet.ink },
});
