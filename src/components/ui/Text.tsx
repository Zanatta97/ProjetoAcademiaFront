import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { colors, textVariants, type ColorToken, type TextVariant } from '@/theme';

export interface TextProps extends NativeTextProps {
  /** Estilo tipográfico da escala do tema. Padrão: `body`. */
  variant?: TextVariant;
  /** Token de cor. Padrão: `textMain`. */
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
}

/** Texto da interface em Inter. Para números de treino, use `Mono`. */
export function Text({ variant = 'body', color = 'textMain', align, style, ...rest }: TextProps) {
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
