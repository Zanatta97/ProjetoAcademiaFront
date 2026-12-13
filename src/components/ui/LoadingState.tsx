import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { spacing, useColors } from '@/theme';

export interface LoadingStateProps {
  /** Texto opcional abaixo do indicador. */
  message?: string;
}

/** Primeira carga de uma tela: indicador centralizado. */
export function LoadingState({ message }: LoadingStateProps) {
  const colors = useColors();

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? 'Carregando'}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      {message && (
        <Text variant="caption" color="textMuted" align="center">
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
});
