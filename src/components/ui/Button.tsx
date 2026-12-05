import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Text } from '@/components/ui/Text';
import {
  colors,
  gradientDirection,
  gradients,
  opacity,
  radius,
  spacing,
  touchTarget,
} from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** Padrão: `primary` (gradiente azul). `danger` é para ações destrutivas, como finalizar treino. */
  variant?: ButtonVariant;
  /** Mostra o indicador e bloqueia o toque, mantendo o tamanho do botão. */
  loading?: boolean;
  disabled?: boolean;
  /** Ícone à esquerda do rótulo. */
  icon?: ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const isBlocked = disabled || loading;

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
      {variant === 'primary' && (
        <LinearGradient
          colors={gradients.primary}
          start={gradientDirection.start}
          end={gradientDirection.end}
          style={StyleSheet.absoluteFill}
        />
      )}
      {/* O conteúdo fica no lugar (invisível) durante o loading para o botão não mudar de tamanho. */}
      <View style={[styles.content, loading && styles.hidden]}>
        {icon}
        <Text variant="bodyStrong" color="textMain" numberOfLines={1}>
          {label}
        </Text>
      </View>
      {loading && (
        <ActivityIndicator
          color={colors.textMain}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Carregando"
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget + spacing.xs,
    minWidth: touchTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.failure,
  },
});
