import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, Plus } from 'lucide-react-native';

import { Badge, Text } from '@/components/ui';
import { opacity, spacing, touchTarget, useColors, useThemedStyles, type Palette } from '@/theme';

import { getMuscleGroupLabel } from '../muscleGroups';
import type { ExerciseResponse } from '../types';

export interface ExerciseListItemProps {
  exercise: ExerciseResponse;
  onPress: (exercise: ExerciseResponse) => void;
  /** No modo seletor o ícone vira "+" e o toque escolhe o exercício. */
  selectMode?: boolean;
}

/** Item do catálogo: nome, grupo muscular e selos "Global" / "Arquivado". */
export function ExerciseListItem({ exercise, onPress, selectMode = false }: ExerciseListItemProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const groupLabel = getMuscleGroupLabel(exercise.muscleGroup);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}, ${groupLabel}${exercise.isGlobal ? ', global' : ''}${
        exercise.isArchived ? ', arquivado' : ''
      }`}
      accessibilityHint={selectMode ? 'Escolhe este exercício' : 'Abre o exercício'}
      onPress={() => onPress(exercise)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <Text
          variant="bodyStrong"
          color={exercise.isArchived ? 'textMuted' : 'textMain'}
          numberOfLines={2}
        >
          {exercise.name}
        </Text>
        <View style={styles.meta}>
          <Text variant="caption" color="textMuted">
            {groupLabel}
          </Text>
          {exercise.isGlobal && <Badge label="Global" tone="primary" />}
          {exercise.isArchived && <Badge label="Arquivado" />}
        </View>
      </View>
      {selectMode ? (
        <Plus size={20} color={colors.primaryText} />
      ) : (
        <ChevronRight size={20} color={colors.textMuted} />
      )}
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
      gap: spacing.xs,
    },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    pressed: {
      opacity: opacity.pressed,
    },
  });
