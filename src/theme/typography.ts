import type { TextStyle } from 'react-native';

/**
 * No Android, fonte customizada não troca de peso por `fontWeight`: cada peso é uma família.
 * Por isso o peso vem sempre do `fontFamily`.
 */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 40,
} as const;

export type TextVariant =
  'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';

export const textVariants: Record<TextVariant, TextStyle> = {
  display: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.display,
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xxl,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  heading: { fontFamily: fontFamily.semibold, fontSize: fontSize.lg, lineHeight: 24 },
  body: { fontFamily: fontFamily.regular, fontSize: fontSize.md, lineHeight: 22 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: fontSize.md, lineHeight: 22 },
  caption: { fontFamily: fontFamily.regular, fontSize: fontSize.sm, lineHeight: 18 },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.xs,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
};

export type MonoVariant = 'display' | 'large' | 'body' | 'small';

/** Números de carga, repetição e tempo: dígitos de largura fixa para não pularem de lugar. */
export const monoVariants: Record<MonoVariant, TextStyle> = {
  display: { fontFamily: fontFamily.monoBold, fontSize: 56, lineHeight: 64 },
  large: { fontFamily: fontFamily.monoBold, fontSize: fontSize.xxl, lineHeight: 34 },
  body: { fontFamily: fontFamily.mono, fontSize: fontSize.md, lineHeight: 22 },
  small: { fontFamily: fontFamily.mono, fontSize: fontSize.sm, lineHeight: 18 },
};
