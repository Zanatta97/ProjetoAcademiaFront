import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Inbox } from 'lucide-react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme';

export interface EmptyStateProps {
  title: string;
  message?: string;
  /** Ícone no topo. Padrão: caixa vazia. */
  icon?: ReactNode;
  /** Ação principal da tela (ex.: "Criar primeira ficha"). Só aparece com `onAction`. */
  actionLabel?: string;
  onAction?: () => void;
}

/** Lista vazia: explica o vazio e oferece a ação principal. */
export function EmptyState({ title, message, icon, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ?? <Inbox size={32} color={colors.textMuted} strokeWidth={1.75} />}
      <View style={styles.texts}>
        <Text variant="heading" align="center">
          {title}
        </Text>
        {message && (
          <Text variant="body" color="textMuted" align="center">
            {message}
          </Text>
        )}
      </View>
      {actionLabel && onAction && <Button label={actionLabel} onPress={onAction} />}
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
