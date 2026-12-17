import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { opacity, spacing, touchTarget } from '@/theme';

export interface AuthSwitchLinkProps {
  /** Ex.: "Ainda não tem conta?" */
  question: string;
  /** Ex.: "Criar conta" */
  actionLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Rodapé que alterna entre entrar e criar conta. */
export function AuthSwitchLink({
  question,
  actionLabel,
  onPress,
  disabled = false,
}: AuthSwitchLinkProps) {
  return (
    <View style={styles.row}>
      <Text color="textMuted">{question}</Text>
      <Pressable
        accessibilityRole="link"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.action,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        <Text variant="bodyStrong" color="primaryText">
          {actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  action: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  pressed: {
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});
