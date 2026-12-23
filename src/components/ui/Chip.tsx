import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/Text';
import { opacity, radius, spacing, touchTarget, useThemedStyles, type Palette } from '@/theme';

export interface ChipProps {
  label: string;
  /** Quando o texto sozinho não basta (ex.: a unidade de uma série). Padrão: `label`. */
  accessibilityLabel?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

/** Opção de filtro ou de escolha única (ex.: grupo muscular). Selecionado: borda, texto e fundo azuis. */
export function Chip({
  label,
  accessibilityLabel = label,
  selected,
  onPress,
  disabled = false,
}: ChipProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text variant="caption" color={selected ? 'primaryText' : 'textMuted'}>
        {label}
      </Text>
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    chip: {
      minHeight: touchTarget - spacing.sm,
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.control,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
    selected: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    pressed: {
      backgroundColor: colors.controlPressed,
    },
    disabled: {
      opacity: opacity.disabled,
    },
  });
