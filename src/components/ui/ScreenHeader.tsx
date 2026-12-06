import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';

import { Text } from '@/components/ui/Text';
import { colors, opacity, spacing, touchTarget } from '@/theme';

export interface ScreenHeaderProps {
  title: string;
  /** Mostra o botão de voltar. */
  onBack?: () => void;
  /** Ação à direita do título (ex.: botão "+ Novo"). */
  right?: ReactNode;
}

const ICON_SIZE = 24;

/** Cabeçalho das telas fora das abas: voltar, título e uma ação opcional. */
export function ScreenHeader({ title, onBack, right }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={spacing.xs}
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ChevronLeft size={ICON_SIZE} color={colors.textMain} />
        </Pressable>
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
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    // Alinha o ícone com a margem da tela, mantendo a área de toque.
    marginLeft: -spacing.md,
  },
  title: {
    flex: 1,
  },
  pressed: {
    opacity: opacity.pressed,
  },
});
