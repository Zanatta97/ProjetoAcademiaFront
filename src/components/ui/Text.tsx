import type { ComponentRef, Ref } from 'react';
import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { textVariants, useColors, type TextColorToken, type TextVariant } from '@/theme';

export interface TextProps extends NativeTextProps {
  /** Estilo tipográfico da escala do tema. Padrão: `body`. */
  variant?: TextVariant;
  /** Token de cor de texto. Padrão: `textMain`. */
  color?: TextColorToken;
  align?: 'left' | 'center' | 'right';
  ref?: Ref<ComponentRef<typeof NativeText>>;
}

/** Texto da interface em Inter. Para números de treino, use `Mono`. */
export function Text({ variant = 'body', color = 'textMain', align, style, ...rest }: TextProps) {
  const colors = useColors();

  return (
    <NativeText
      style={[
        textVariants[variant],
        { color: colors[color] },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}
