import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useType } from '@core/i18n/typography';
import { radius, sheet, spacing } from '@core/theme/tokens';

interface SoftPermissionSheetProps {
  title: string;
  body: string;
  confirmLabel: string;
  declineLabel: string;
  onConfirm: () => void;
  onDecline: () => void;
}

/** Explains a permission before the system dialog, or how to turn it on in Settings. */
export function SoftPermissionSheet({
  title,
  body,
  confirmLabel,
  declineLabel,
  onConfirm,
  onDecline,
}: SoftPermissionSheetProps) {
  const type = useType();
  return (
    <View style={styles.content}>
      <Text accessibilityRole="header" style={[type.title, styles.text]}>
        {title}
      </Text>
      <Text style={[type.label, styles.text]}>{body}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onConfirm}
        style={[styles.button, styles.confirm]}
      >
        <Text style={[type.label, styles.confirmText]}>{confirmLabel}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onDecline} style={styles.button}>
        <Text style={[type.label, styles.text]}>{declineLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.sm, backgroundColor: sheet.surface },
  button: {
    minHeight: spacing.xl,
    padding: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  confirm: { marginTop: spacing.xs, backgroundColor: sheet.ink },
  confirmText: { color: sheet.surface },
  text: { color: sheet.ink },
});
