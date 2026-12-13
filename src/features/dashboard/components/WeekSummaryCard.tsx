import { StyleSheet, View } from 'react-native';

import { Card, Mono, ProgressBar, Text } from '@/components/ui';
import { spacing, useThemedStyles, type Palette } from '@/theme';
import { formatWeight } from '@/utils/format';

import {
  cardioProgress,
  describeVolumeChange,
  formatActiveTime,
  volumeChange,
  workoutProgress,
} from '../logic/summary';

export interface WeekSummaryCardProps {
  workoutsCompleted: number;
  workoutsPlanned: number;
  volumeKg: number;
  previousVolumeKg: number;
  cardioMinutes: number;
  /** 0 é "sem meta". */
  cardioGoalMinutes: number;
  activeTimeSeconds: number;
}

/** Card "Semana": treinos feitos × planejados, volume (com variação), cardio × meta e tempo ativo. */
export function WeekSummaryCard({
  workoutsCompleted,
  workoutsPlanned,
  volumeKg,
  previousVolumeKg,
  cardioMinutes,
  cardioGoalMinutes,
  activeTimeSeconds,
}: WeekSummaryCardProps) {
  const styles = useThemedStyles(createStyles);
  const workouts = workoutProgress(workoutsCompleted, workoutsPlanned);
  const cardio = cardioProgress(cardioMinutes, cardioGoalMinutes);
  const change = volumeChange(volumeKg, previousVolumeKg);

  return (
    <Card style={styles.card} testID="week-summary">
      <Text variant="label" color="textMuted" accessibilityRole="header">
        Semana
      </Text>

      <View style={styles.block}>
        <View style={styles.line}>
          <Text style={styles.name}>Treinos</Text>
          <Mono
            variant="body"
            accessibilityLabel={`${workoutsCompleted} de ${workoutsPlanned} treinos planejados`}
          >
            {workoutsCompleted}/{workoutsPlanned}
          </Mono>
        </View>
        {workouts.hasGoal ? (
          <ProgressBar
            value={workouts.ratio}
            accessibilityLabel={`Treinos: ${workoutsCompleted} de ${workoutsPlanned}`}
          />
        ) : (
          <Text variant="caption" color="textMuted">
            Nenhuma ficha com dia marcado nesta semana.
          </Text>
        )}
      </View>

      <View style={styles.block}>
        <View style={styles.line}>
          <Text style={styles.name}>Cardio</Text>
          <Mono
            variant="body"
            accessibilityLabel={
              cardio.hasGoal
                ? `${cardioMinutes} de ${cardioGoalMinutes} minutos de cardio`
                : `${cardioMinutes} minutos de cardio`
            }
          >
            {cardio.hasGoal ? `${cardioMinutes}/${cardioGoalMinutes} min` : `${cardioMinutes} min`}
          </Mono>
        </View>
        {cardio.hasGoal ? (
          <ProgressBar
            value={cardio.ratio}
            accessibilityLabel={`Cardio: ${cardioMinutes} de ${cardioGoalMinutes} minutos`}
          />
        ) : (
          <Text variant="caption" color="textMuted">
            Sem meta semanal. Defina no Perfil.
          </Text>
        )}
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="caption" color="textMuted">
            Volume
          </Text>
          <Mono variant="large" adjustsFontSizeToFit numberOfLines={1}>
            {formatWeight(volumeKg)}
          </Mono>
          <Text variant="caption" color={change.trend === 'up' ? 'successText' : 'textMuted'}>
            {describeVolumeChange(change)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text variant="caption" color="textMuted">
            Tempo ativo
          </Text>
          <Mono variant="large" adjustsFontSizeToFit numberOfLines={1}>
            {formatActiveTime(activeTimeSeconds)}
          </Mono>
          <Text variant="caption" color="textMuted">
            Treino e cardio
          </Text>
        </View>
      </View>
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      gap: spacing.lg,
    },
    block: {
      gap: spacing.sm,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    name: {
      flex: 1,
    },
    stats: {
      flexDirection: 'row',
      gap: spacing.lg,
    },
    stat: {
      flex: 1,
      gap: spacing.xxs,
    },
    divider: {
      width: StyleSheet.hairlineWidth * 2,
      backgroundColor: colors.border,
    },
  });
