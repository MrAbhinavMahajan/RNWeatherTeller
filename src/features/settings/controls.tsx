import { useState, type ReactNode } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { useType } from '@core/i18n/typography';
import { sheet, spacing, tabularNums } from '@core/theme/tokens';
import { GlassCard } from '@shared/GlassCard';
import { OptionSheet } from '@shared/OptionSheet';
import type { Option } from '@shared/SegmentedControl';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const type = useType();
  return (
    <View style={styles.section}>
      <Text style={[type.overline, styles.sectionTitle, styles.text]}>{title}</Text>
      <GlassCard polarity="light" style={styles.card}>
        {children}
      </GlassCard>
    </View>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const type = useType();
  return (
    <View style={styles.field}>
      <Text style={[type.label, styles.text]}>{label}</Text>
      {children}
      {hint && <Text style={[type.caption, styles.text]}>{hint}</Text>}
    </View>
  );
}

interface RowProps {
  label: string;
  value: string;
  /** Absent = the row is information only. */
  onPress?: () => void;
  /** A chevron shows that the row opens a list. It points to the end side, so it mirrors in RTL. */
  chevron?: boolean;
}

export function Row({ label, value, onPress, chevron = false }: RowProps) {
  const type = useType();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      disabled={!onPress}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={[type.label, styles.text, styles.rowLabel]}>{label}</Text>
      <View style={styles.rowEnd}>
        <Text style={[type.label, tabularNums, styles.text, styles.rowValue]}>{value}</Text>
        {chevron && <Text style={[type.label, styles.text, styles.chevron]}>›</Text>}
      </View>
    </Pressable>
  );
}

interface PickerRowProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onSelect: (value: T) => void;
}

export function PickerRow<T extends string>({
  label,
  options,
  value,
  onSelect,
}: PickerRowProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);

  return (
    <>
      <Row label={label} value={current?.label ?? ''} chevron onPress={() => setOpen(true)} />
      <OptionSheet
        visible={open}
        title={label}
        sections={[{ title: label, options }]}
        value={value}
        onSelect={onSelect}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  sectionTitle: { marginStart: spacing.sm },
  card: { padding: spacing.sm, gap: spacing.sm },
  field: { gap: spacing.xs },
  // The value goes to a second line when a long label or large text leaves no room for it.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.xs,
    minHeight: spacing.xl,
  },
  rowEnd: { flexDirection: 'row', flexShrink: 1, marginStart: 'auto', gap: spacing.xs },
  rowLabel: { flexGrow: 1, flexShrink: 1 },
  rowValue: { flexShrink: 1, textAlign: 'end' },
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
  text: { color: sheet.ink },
});
