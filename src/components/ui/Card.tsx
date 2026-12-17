import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useThemedStyles, type Palette } from '@/theme';

export interface CardProps {
  children: ReactNode;
  /** Padrão: `true`. Desligue quando o conteúdo precisar encostar na borda (lista, imagem). */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Superfície elevada sobre o fundo `bg`. */
export function Card({ children, padded = true, style, testID }: CardProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View testID={testID} style={[styles.card, padded && styles.padded, style]}>
      {children}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.border,
    },
    padded: {
      padding: spacing.lg,
    },
  });
