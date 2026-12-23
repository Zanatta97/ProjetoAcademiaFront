import { StyleSheet, View } from 'react-native';
import { Plus, Timer } from 'lucide-react-native';

import { Badge, Button, Card, IconBox, Text } from '@/components/ui';
import { describePlannedSet, formatRest } from '@/features/workouts/logic/plannedSets';
import type { WorkoutExerciseResponse } from '@/features/workouts/types';
import { spacing, useColors, useThemedStyles, type Palette } from '@/theme';

import { EMPTY_ROW_VALUES, type RowInputValues } from '../logic/rowInputs';
import type { SessionRow } from '../logic/sessionRows';
import type { WeightType } from '../weightTypes';
import { SessionSetRow, SET_ROW_COLUMNS } from './SessionSetRow';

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
  onChangeWeightType: (row: SessionRow, weightType: WeightType) => void;
  onChangeObservations: (row: SessionRow, text: string) => void;
  onToggleComplete: (row: SessionRow) => void;
  onAddExtra: () => void;
  onRemoveExtra: () => void;
}

/** Um exercício do treino ativo: nome, alvo, descanso, observação e as linhas de série. */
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
  onChangeWeightType,
  onChangeObservations,
  onToggleComplete,
  onAddExtra,
  onRemoveExtra,
}: SessionExerciseCardProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const done = rows.filter((row) => completedKeys.has(row.key)).length;
  const plan = [...exercise.plannedSets]
    .sort((a, b) => a.order - b.order)
    .map(describePlannedSet)
    .join(' · ');
  const lastRow = rows[rows.length - 1];
  const hasHints = rows.some((row) => values.get(row.key)?.hintReps != null);
  const removableKey = lastRow?.isExtra && !completedKeys.has(lastRow.key) ? lastRow.key : null;

  return (
    <Card padded={false} style={[styles.card, isCurrent && styles.current]}>
      <View style={styles.header}>
        <IconBox label={String(position)} />
        <View style={styles.title}>
          <Text variant="heading" accessibilityRole="header">
            {exercise.exerciseName}
          </Text>
          {plan ? (
            <Text variant="caption" color="textMuted">
              {plan}
            </Text>
          ) : null}
          <View style={styles.rest}>
            <Timer size={14} color={colors.textMuted} />
            <Text variant="caption" color="textMuted">
              Descanso {formatRest(restSeconds)}
            </Text>
          </View>
          {exercise.observations && <Text variant="caption">{exercise.observations}</Text>}
          {hasHints && (
            <Text variant="caption" color="textMuted">
              Em cinza nos campos: a última vez neste treino.
            </Text>
          )}
        </View>
        <Badge
          mono
          label={`${done}/${rows.length}`}
          tone={done === rows.length && rows.length > 0 ? 'success' : 'muted'}
        />
      </View>

      {/* Visual: cada campo da linha já diz ao leitor de tela o que é. */}
      <View style={styles.columns} importantForAccessibility="no-hide-descendants">
        <Text variant="label" color="textMuted" align="center" style={styles.labelColumn}>
          Nº
        </Text>
        <Text variant="label" color="textMuted" style={styles.targetColumn}>
          Alvo
        </Text>
        <Text variant="label" color="textMuted" align="center" style={styles.weightColumn}>
          Carga
        </Text>
        <Text variant="label" color="textMuted" align="center" style={styles.repsColumn}>
          Reps
        </Text>
        <View style={styles.checkColumn} />
      </View>

      {rows.map((row, index) => {
        const value = values.get(row.key) ?? EMPTY_ROW_VALUES;
        return (
          <View key={row.key} style={index > 0 && styles.rowDivider}>
            <SessionSetRow
              row={row}
              exerciseName={exercise.exerciseName}
              values={value}
              completed={completedKeys.has(row.key)}
              error={errors[row.key]}
              onChangeWeight={(text) => onChangeWeight(row, text)}
              onChangeReps={(text) => onChangeReps(row, text)}
              onChangeWeightType={(weightType) => onChangeWeightType(row, weightType)}
              onChangeObservations={(text) => onChangeObservations(row, text)}
              onToggleComplete={() => onToggleComplete(row)}
              onRemove={row.key === removableKey ? onRemoveExtra : undefined}
            />
          </View>
        );
      })}

      <View style={styles.footer}>
        <Button
          label="Adicionar série"
          variant="secondary"
          icon={Plus}
          accessibilityLabel={`Adicionar série em ${exercise.exerciseName}`}
          onPress={onAddExtra}
          fullWidth
        />
      </View>
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      // Recorta as faixas de ponta a ponta no raio do card.
      overflow: 'hidden',
    },
    current: {
      borderColor: colors.primary,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
      padding: spacing.md,
    },
    title: {
      flex: 1,
      gap: spacing.xxs,
    },
    rest: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    columns: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colors.inset,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderBottomWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.border,
    },
    labelColumn: {
      width: SET_ROW_COLUMNS.label,
    },
    targetColumn: {
      flex: 1,
    },
    weightColumn: {
      width: SET_ROW_COLUMNS.weight,
    },
    repsColumn: {
      width: SET_ROW_COLUMNS.reps,
    },
    checkColumn: {
      width: SET_ROW_COLUMNS.check,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: colors.border,
    },
    footer: {
      padding: spacing.md,
      backgroundColor: colors.inset,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: colors.border,
    },
  });
