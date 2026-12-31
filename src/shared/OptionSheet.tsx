import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useType } from '@core/i18n/typography';
import { MAX_CONTENT_WIDTH } from '@core/theme/responsive';
import { radius, sheet, spacing } from '@core/theme/tokens';

import type { Option } from './SegmentedControl';

interface OptionSheetProps<T extends string> {
  visible: boolean;
  /** The screen-reader name of the list. */
  title: string;
  sections: readonly { title: string; options: readonly Option<T>[] }[];
  value: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

/** A bottom sheet with one choice from a list. A tap on an option selects it and closes the sheet. */
export function OptionSheet<T extends string>({
  visible,
  title,
  sections,
  value,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  const type = useType();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onClose}
        style={styles.backdrop}
      />
      <ScrollView style={styles.panel} contentContainerStyle={styles.content}>
        {sections.map((section) => (
          <View
            key={section.title}
            accessibilityRole="radiogroup"
            accessibilityLabel={section.title}
          >
            <Text style={[type.overline, styles.text]}>{section.title}</Text>
            {section.options.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: option.value === value }}
                onPress={() => {
                  onSelect(option.value);
                  onClose();
                }}
                style={styles.row}
              >
                <View style={styles.label}>
                  <Text style={[type.body, styles.text]}>{option.label}</Text>
                  {option.detail && (
                    <Text style={[type.caption, styles.text]}>{option.detail}</Text>
                  )}
                </View>
                {option.value === value && <Text style={[type.body, styles.text]}>✓</Text>}
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Behind the panel, so the area outside its rounded corners is dimmed too.
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  panel: {
    flexGrow: 0,
    maxHeight: '85%',
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    marginTop: 'auto',
    alignSelf: 'center',
    borderTopStartRadius: radius.card,
    borderTopEndRadius: radius.card,
    backgroundColor: sheet.raised,
  },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: spacing.xl,
    paddingVertical: spacing.xs,
  },
  label: { flex: 1 },
  text: { color: sheet.ink },
});
