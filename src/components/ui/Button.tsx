import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Text } from '@/components/ui/Text';
import {
  opacity,
  radius,
  spacing,
  touchTarget,
  useColors,
  useThemedStyles,
  type Palette,
  type TextColorToken,
} from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /**
   * Muda só a borda e o texto; o fundo é sempre `control`. Padrão: `primary` (azul), a ação principal.
   * `secondary`: borda e texto neutros. `danger`: ações destrutivas, como finalizar treino.
   */
  variant?: ButtonVariant;
  /** Mostra o indicador e bloqueia o toque, mantendo o tamanho do botão. */
  loading?: boolean;
  disabled?: boolean;
  /** Ícone à esquerda do rótulo, na cor do texto da variante. */
  icon?: LucideIcon;
  fullWidth?: boolean;
  /** Linhas do rótulo antes de cortar. Padrão: 1. */
  labelLines?: number;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

const ICON_SIZE = 18;

/** Cor do rótulo, do ícone e do indicador de loading. */
const CONTENT_COLORS: Record<ButtonVariant, TextColorToken> = {
  primary: 'primaryText',
  secondary: 'textMain',
  danger: 'failureText',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon: Icon,
  fullWidth = false,
  labelLines = 1,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const variantStyles = useThemedStyles(createVariantStyles);
  const isBlocked = disabled || loading;
  const contentColor = CONTENT_COLORS[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      disabled={isBlocked}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        fullWidth && styles.fullWidth,
        pressed && !isBlocked && styles.pressed,
        disabled && !loading && styles.disabled,
        style,
      ]}
    >
      {/* O conteúdo fica no lugar (invisível) durante o loading para o botão não mudar de tamanho. */}
      <View style={[styles.content, loading && styles.hidden]}>
        {Icon && <Icon size={ICON_SIZE} color={colors[contentColor]} />}
        <Text
          variant="bodyStrong"
          color={contentColor}
          numberOfLines={labelLines}
          align={labelLines > 1 ? 'center' : undefined}
        >
          {label}
        </Text>
      </View>
      {loading && (
        <ActivityIndicator
          color={colors[contentColor]}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Carregando"
        />
      )}
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    base: {
      minHeight: touchTarget + spacing.xs,
      minWidth: touchTarget,
      paddingHorizontal: spacing.xl,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.control,
      borderWidth: StyleSheet.hairlineWidth * 2,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    hidden: {
      opacity: 0,
    },
    pressed: {
      backgroundColor: colors.controlPressed,
    },
    disabled: {
      opacity: opacity.disabled,
    },
  });

const createVariantStyles = (colors: Palette) =>
  StyleSheet.create({
    primary: {
      borderColor: colors.primary,
    },
    secondary: {
      borderColor: colors.controlBorder,
    },
    danger: {
      borderColor: colors.failure,
    },
  });
