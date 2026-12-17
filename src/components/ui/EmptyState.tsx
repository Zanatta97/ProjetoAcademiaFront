import { StyleSheet, View } from 'react-native';
import { Inbox, type LucideIcon } from 'lucide-react-native';

import { Button } from '@/components/ui/Button';
import { IconBox } from '@/components/ui/IconBox';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/theme';

export interface EmptyStateProps {
  title: string;
  message?: string;
  /** Ícone no topo. Padrão: caixa vazia. */
  icon?: LucideIcon;
  /** Ação principal da tela (ex.: "Criar primeira ficha"). Só aparece com `onAction`. */
  actionLabel?: string;
  onAction?: () => void;
}

/** Lista vazia: explica o vazio e oferece a ação principal. */
export function EmptyState({
  title,
  message,
  icon = Inbox,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <IconBox icon={icon} tone="muted" size="lg" />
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
