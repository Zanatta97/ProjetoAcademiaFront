import { Pressable, StyleSheet } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { opacity, radius, touchTarget, useColors, useThemedStyles, type Palette } from '@/theme';

export interface IconButtonProps {
  icon: LucideIcon;
  /** `default`: `textMain`. `muted`: ação secundária da linha, como remover. */
  tone?: 'default' | 'muted';
  /** Obrigatório: o botão não tem texto visível. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

const ICON_SIZE = 20;

/** Botão só de ícone, com a área de toque mínima de 44×44 (voltar, subir, descer, remover). */
export function IconButton({
  icon: Icon,
  tone = 'default',
  accessibilityLabel,
  onPress,
  disabled = false,
}: IconButtonProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);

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
      <Icon size={ICON_SIZE} color={tone === 'muted' ? colors.textMuted : colors.textMain} />
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    button: {
      width: touchTarget,
      height: touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
    },
    pressed: {
      backgroundColor: colors.controlPressed,
    },
    disabled: {
      opacity: opacity.disabled,
    },
  });
