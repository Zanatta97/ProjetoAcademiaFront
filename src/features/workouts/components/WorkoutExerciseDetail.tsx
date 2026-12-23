import { StyleSheet, View } from 'react-native';

import { Card, IconBox, Mono, Text } from '@/components/ui';
import { spacing, useThemedStyles, type Palette } from '@/theme';

import { describePlannedSet, formatRest } from '../logic/plannedSets';
import type { WorkoutExerciseResponse } from '../types';
import { SetTypeTag } from './SetTypeTag';

export interface WorkoutExerciseDetailProps {
  exercise: WorkoutExerciseResponse;
  /** Posição na ficha, a partir de 1. */
  position: number;
}

/** Exercício no detalhe da ficha: nome, descanso, observações e séries planejadas descritas. Só leitura. */
export function WorkoutExerciseDetail({ exercise, position }: WorkoutExerciseDetailProps) {
  const styles = useThemedStyles(createStyles);
  const sets = [...exercise.plannedSets].sort((a, b) => a.order - b.order);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBox size="sm" label={String(position)} />
        <Text variant="bodyStrong" style={styles.name}>
          {exercise.exerciseName}
        </Text>
      </View>
      <Text variant="caption" color="textMuted">
        {exercise.restSeconds !== null
          ? `Descanso de ${formatRest(exercise.restSeconds)}`
          : 'Descanso padrão do perfil'}
      </Text>
      {exercise.observations && <Text variant="caption">{exercise.observations}</Text>}
      {sets.length === 0 ? (
        <Text variant="caption" color="textMuted">
          Nenhuma série planejada.
        </Text>
      ) : (
        <View style={styles.sets}>
          {sets.map((set) => (
            <View key={set.id} style={styles.setRow}>
              <SetTypeTag setType={set.setType} />
              <Mono variant="small" style={styles.description}>
                {describePlannedSet(set)}
              </Mono>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      gap: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    name: {
      flex: 1,
    },
    sets: {
      gap: spacing.sm,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: colors.border,
    },
    setRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    description: {
      flex: 1,
    },
  });
