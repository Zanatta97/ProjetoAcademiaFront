import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { IconBox, Text } from '@/components/ui';
import { opacity, spacing, touchTarget, useColors } from '@/theme';

export interface ProgressShortcutProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onPress: () => void;
}

/** Atalho da aba Progresso (histórico de treinos, peso e IMC, cardio). */
export function ProgressShortcut({ icon, title, description, onPress }: ProgressShortcutProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <IconBox icon={icon} />
      <View style={styles.texts}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color="textMuted">
          {description}
        </Text>
      </View>
      <ChevronRight size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touchTarget + spacing.md,
    paddingVertical: spacing.sm,
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
  pressed: {
    opacity: opacity.pressed,
  },
});
