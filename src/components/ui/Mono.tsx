import { StyleSheet, Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { colors, monoVariants, type ColorToken, type MonoVariant } from '@/theme';

export interface MonoProps extends NativeTextProps {
  /** Tamanho da escala numérica. Padrão: `body`. */
  variant?: MonoVariant;
  /** Token de cor. Padrão: `textMain`. */
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
}

/**
 * Números de carga, repetição e tempo em JetBrains Mono com dígitos tabulares, para o valor não
 * pular de lugar quando muda (timer, contador de reps).
 */
export function Mono({ variant = 'body', color = 'textMain', align, style, ...rest }: MonoProps) {
  return (
    <NativeText
      style={[
        styles.mono,
        monoVariants[variant],
        { color: colors[color] },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  mono: {
    fontVariant: ['tabular-nums'],
  },
});
