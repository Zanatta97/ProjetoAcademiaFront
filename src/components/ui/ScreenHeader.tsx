import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { spacing, touchTarget } from '@/theme';

export interface ScreenHeaderProps {
  title: string;
  /** Mostra o botão de voltar. */
  onBack?: () => void;
  /** Ação à direita do título (ex.: botão "+ Novo"). */
  right?: ReactNode;
}

/** Cabeçalho das telas fora das abas: voltar, título e uma ação opcional. */
export function ScreenHeader({ title, onBack, right }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      {onBack && (
        <View style={styles.back}>
          <IconButton icon={ChevronLeft} accessibilityLabel="Voltar" onPress={onBack} />
        </View>
      )}
      <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget,
  },
  back: {
    // Alinha o ícone com a margem da tela, mantendo a área de toque.
    marginLeft: -spacing.md,
  },
  title: {
    flex: 1,
  },
});
