import { useState, type ComponentRef, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { CircleAlert, Eye, EyeOff } from 'lucide-react-native';

import { Text } from '@/components/ui/Text';
import {
  fontFamily,
  fontSize,
  opacity,
  radius,
  spacing,
  touchTarget,
  useColors,
  useThemedStyles,
  type Palette,
} from '@/theme';

export interface InputProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor' | 'editable' | 'secureTextEntry'
> {
  /** Rótulo acima do campo; também é o nome lido pelo leitor de tela. */
  label: string;
  /** Mensagem de erro já traduzida. Com ela, o campo fica marcado como inválido. */
  error?: string;
  /** Texto de apoio abaixo do campo, mostrado quando não há erro. */
  hint?: string;
  disabled?: boolean;
  /** Campo de senha: esconde o texto e mostra o botão de exibir/ocultar. */
  secureTextEntry?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const ICON_SIZE = 20;

/** Campo de texto com rótulo, erro e estado de foco. */
export function Input({
  label,
  error,
  hint,
  disabled = false,
  secureTextEntry = false,
  containerStyle,
  onFocus,
  onBlur,
  ref,
  ...rest
}: InputProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hasError = Boolean(error);

  return (
    <View style={[styles.container, disabled && styles.disabled, containerStyle]}>
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <View style={[styles.field, focused && styles.fieldFocused, hasError && styles.fieldError]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          accessibilityState={{ disabled }}
          editable={!disabled}
          secureTextEntry={secureTextEntry && !revealed}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={styles.input}
          {...rest}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ocultar senha' : 'Mostrar senha'}
            disabled={disabled}
            hitSlop={spacing.xs}
            onPress={() => setRevealed((value) => !value)}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
          >
            {revealed ? (
              <EyeOff size={ICON_SIZE} color={colors.textMuted} />
            ) : (
              <Eye size={ICON_SIZE} color={colors.textMuted} />
            )}
          </Pressable>
        )}
      </View>
      {hasError ? (
        <View style={styles.message} accessibilityLiveRegion="polite">
          <CircleAlert size={14} color={colors.textMain} strokeWidth={2.25} />
          <Text variant="caption" color="textMain" style={styles.messageText}>
            {error}
          </Text>
        </View>
      ) : (
        hint && (
          <Text variant="caption" color="textMuted">
            {hint}
          </Text>
        )
      )}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: spacing.sm,
    },
    disabled: {
      opacity: opacity.disabled,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: touchTarget + spacing.xs,
      backgroundColor: colors.field,
      borderRadius: radius.md,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
    fieldFocused: {
      borderColor: colors.primary,
    },
    // Cor semântica é só de treino (Planejamento): o erro se destaca pela borda em `textMain` e pelo ícone.
    fieldError: {
      borderColor: colors.textMain,
    },
    input: {
      flex: 1,
      alignSelf: 'stretch',
      paddingHorizontal: spacing.lg,
      color: colors.textMain,
      fontFamily: fontFamily.regular,
      fontSize: fontSize.md,
    },
    toggle: {
      width: touchTarget,
      height: touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: opacity.pressed,
    },
    message: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    messageText: {
      flex: 1,
    },
  });
