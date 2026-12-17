import type { ReactElement, ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { spacing, useThemedStyles, type Palette } from '@/theme';

export interface ScreenProps {
  children: ReactNode;
  /** Envolve o conteúdo num `ScrollView`. Padrão: `false`. */
  scrollable?: boolean;
  /** Padrão: `true` (margem horizontal e vertical do tema). */
  padded?: boolean;
  /**
   * Bordas que respeitam a área segura. Padrão: só `top`, porque a barra de abas já cuida da base.
   * Em telas cheias (fora das abas), passe `['top', 'bottom']`.
   */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  /** Pull-to-refresh (só com `scrollable`). */
  refreshControl?: ReactElement<RefreshControlProps>;
  testID?: string;
}

/** Contêiner de toda tela: área segura e fundo `bg`. */
export function Screen({
  children,
  scrollable = false,
  padded = true,
  edges = ['top'],
  contentStyle,
  refreshControl,
  testID,
}: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const innerStyle = [padded && styles.padded, contentStyle];

  return (
    <SafeAreaView edges={edges} style={styles.safeArea} testID={testID}>
      {scrollable ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, innerStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, innerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    fill: {
      flex: 1,
      gap: spacing.md,
    },
    scrollContent: {
      flexGrow: 1,
      gap: spacing.md,
    },
    padded: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
    },
  });
