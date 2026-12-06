import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { opacity, radius, touchTarget } from '@/theme';

export interface IconButtonProps {
  icon: ReactNode;
  /** Obrigatório: o botão não tem texto visível. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Botão só de ícone, com a área de toque mínima de 44×44 (subir, descer, remover). */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  pressed: {
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});
