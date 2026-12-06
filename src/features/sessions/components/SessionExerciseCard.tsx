import { Pressable, StyleSheet, View } from 'react-native';
import { Plus, Timer } from 'lucide-react-native';

import { Card, Mono, Text } from '@/components/ui';
import { describePlannedSet, formatRest } from '@/features/workouts/logic/plannedSets';
import type { WorkoutExerciseResponse } from '@/features/workouts/types';
import { colors, opacity, spacing, touchTarget } from '@/theme';

import type { RowInputValues } from '../logic/rowInputs';
import type { SessionRow } from '../logic/sessionRows';
import { SessionSetRow } from './SessionSetRow';

export interface SessionExerciseCardProps {
  exercise: WorkoutExerciseResponse;
  /** Posição na ficha, a partir de 1. */
  position: number;
  rows: readonly SessionRow[];
  values: ReadonlyMap<string, RowInputValues>;
  completedKeys: ReadonlySet<string>;
  errors: Readonly<Record<string, string>>;
  /** Descanso efetivo depois de cada série (do exercício ou do perfil). */
  restSeconds: number;
  /** Exercício da última série concluída: destacado. */
  isCurrent: boolean;
  onChangeWeight: (row: SessionRow, text: string) => void;
  onChangeReps: (row: SessionRow, text: string) => void;
  onToggleComplete: (row: SessionRow) => void;
  onAddExtra: () => void;
  onRemoveExtra: () => void;
}

/** Um exercício do treino ativo: nome, alvo, descanso e as linhas de série. */
export function SessionExerciseCard({
  exercise,
  position,
  rows,
  values,
  completedKeys,
  errors,
  restSeconds,
  isCurrent,
  onChangeWeight,
  onChangeReps,
  onToggleComplete,
  onAddExtra,
  onRemoveExtra,
}: SessionExerciseCardProps) {
  const done = rows.filter((row) => completedKeys.has(row.key)).length;
  const plan = [...exercise.plannedSets]
    .sort((a, b) => a.order - b.order)
    .map(describePlannedSet)
    .join(' · ');
  const lastRow = rows[rows.length - 1];
  const removableKey = lastRow?.isExtra && !completedKeys.has(lastRow.key) ? lastRow.key : null;

  return (
    <Card style={[styles.card, isCurrent && styles.current]}>
      <View style={styles.header}>
        <View style={styles.title}>
          <Text variant="label" color="textMuted">
            Exercício {position}
          </Text>
          <Text variant="heading" accessibilityRole="header">
            {exercise.exerciseName}
          </Text>
          {plan ? (
            <Text variant="caption" color="textMuted">
              {plan}
            </Text>
          ) : null}
        </View>
        <Mono
          variant="small"
          color={done === rows.length && rows.length > 0 ? 'success' : 'textMuted'}
        >
          {done}/{rows.length}
        </Mono>
      </View>

      <View style={styles.rest}>
        <Timer size={14} color={colors.textMuted} />
        <Text variant="caption" color="textMuted">
          Descanso {formatRest(restSeconds)}
        </Text>
      </View>

      <View style={styles.rows}>
        {rows.map((row) => {
          const value = values.get(row.key) ?? { weight: '', reps: '' };
          return (
            <SessionSetRow
              key={row.key}
              row={row}
              exerciseName={exercise.exerciseName}
              weight={value.weight}
              reps={value.reps}
              completed={completedKeys.has(row.key)}
              error={errors[row.key]}
              onChangeWeight={(text) => onChangeWeight(row, text)}
              onChangeReps={(text) => onChangeReps(row, text)}
              onToggleComplete={() => onToggleComplete(row)}
              onRemove={row.key === removableKey ? onRemoveExtra : undefined}
            />
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Adicionar série em ${exercise.exerciseName}`}
        onPress={onAddExtra}
        style={({ pressed }) => [styles.add, pressed && styles.pressed]}
      >
        <Plus size={16} color={colors.primary} />
        <Text variant="bodyStrong" color="primary">
          Adicionar série
        </Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  current: {
    borderColor: colors.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  title: {
    flex: 1,
    gap: spacing.xxs,
  },
  rest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  rows: {
    gap: spacing.xxs,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: touchTarget,
  },
  pressed: {
    opacity: opacity.pressed,
  },
});
