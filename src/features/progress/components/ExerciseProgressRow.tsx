import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Badge, Mono, Text } from '@/components/ui';
import { formatLoad } from '@/features/sessions/weightTypes';
import { opacity, spacing, touchTarget, useColors, useThemedStyles, type Palette } from '@/theme';

import type { ExerciseProgressSummary } from '../logic/exerciseList';

export interface ExerciseProgressRowProps {
  item: ExerciseProgressSummary;
  /** Sem `onPress` (exercício não achado no catálogo), a linha não abre o detalhe. */
  onPress?: () => void;
}

const describeCount = (count: number): string =>
  count === 1 ? '1 registro' : `${count} registros`;

/** Exercício na aba Progresso: nome, melhor carga do período e número de registros. */
export function ExerciseProgressRow({ item, onPress }: ExerciseProgressRowProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const best = `${formatLoad(item.bestLoad)} × ${item.bestReps}`;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${item.exerciseName}${item.isArchived ? ', arquivado' : ''}: melhor ${formatLoad(item.bestLoad)} por ${item.bestReps} repetições, ${describeCount(item.recordCount)}`}
      accessibilityHint={onPress ? 'Abre a evolução do exercício' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <View style={styles.titleRow}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {item.exerciseName}
          </Text>
          {item.isArchived && <Badge label="Arquivado" />}
        </View>
        <Text variant="caption" color="textMuted">
          {describeCount(item.recordCount)}
        </Text>
      </View>
      <View style={styles.best}>
        <Text variant="caption" color="textMuted">
          Melhor
        </Text>
        <Mono>{best}</Mono>
      </View>
      {onPress && <ChevronRight size={20} color={colors.textMuted} />}
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: touchTarget + spacing.lg,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth * 2,
      borderBottomColor: colors.border,
    },
    texts: {
      flex: 1,
      gap: spacing.xxs,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    name: {
      flexShrink: 1,
    },
    best: {
      alignItems: 'flex-end',
      gap: spacing.xxs,
    },
    pressed: {
      opacity: opacity.pressed,
    },
  });
