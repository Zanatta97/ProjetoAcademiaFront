import { StyleSheet, View } from 'react-native';
import { CircleAlert } from 'lucide-react-native';

import { Button } from '@/components/ui/Button';
import { IconBox } from '@/components/ui/IconBox';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/theme';

export interface ErrorStateProps {
  /** Mensagem já traduzida para o usuário (ex.: `detail` do `ProblemDetails`). */
  message: string;
  onRetry: () => void;
  /** Padrão: "Não foi possível carregar". */
  title?: string;
  /** Desabilita o botão enquanto a nova tentativa roda. */
  retrying?: boolean;
}

/** Erro sem dado para mostrar: mensagem e botão "Tentar de novo". */
export function ErrorState({
  message,
  onRetry,
  title = 'Não foi possível carregar',
  retrying = false,
}: ErrorStateProps) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <IconBox icon={CircleAlert} tone="muted" size="lg" />
      <View style={styles.texts}>
        <Text variant="heading" align="center">
          {title}
        </Text>
        <Text variant="body" color="textMuted" align="center">
          {message}
        </Text>
      </View>
      <Button label="Tentar de novo" variant="secondary" onPress={onRetry} loading={retrying} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  texts: {
    gap: spacing.xs,
  },
});
