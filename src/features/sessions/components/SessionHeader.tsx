import { StyleSheet, View } from 'react-native';

import { Button, Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDuration, formatWeight } from '@/utils/format';

export interface SessionHeaderProps {
  workoutName: string;
  /** Desde o início do treino (calculado de `startedAt`). */
  elapsedSeconds: number;
  volumeKg: number;
  completedCount: number;
  totalCount: number;
  onFinish: () => void;
  finishing: boolean;
}

/** Topo do treino ativo: ficha, duração, volume, progresso e o botão Finalizar. */
export function SessionHeader({
  workoutName,
  elapsedSeconds,
  volumeKg,
  completedCount,
  totalCount,
  onFinish,
  finishing,
}: SessionHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.top}>
        <View style={styles.title}>
          <Text variant="label" color="textMuted">
            Treino em andamento
          </Text>
          <Text variant="heading" accessibilityRole="header" numberOfLines={1}>
            {workoutName}
          </Text>
        </View>
        <Button
          label="Finalizar"
          variant="danger"
          onPress={onFinish}
          loading={finishing}
          accessibilityLabel="Finalizar treino"
          style={styles.finish}
        />
      </View>

      <View style={styles.stats}>
        <View
          style={styles.stat}
          accessible
          accessibilityLabel={`Duração ${formatDuration(elapsedSeconds)}`}
        >
          <Text variant="label" color="textMuted">
            Duração
          </Text>
          <Mono variant="body">{formatDuration(elapsedSeconds)}</Mono>
        </View>
        <View
          style={styles.stat}
          accessible
          accessibilityLabel={`Volume ${formatWeight(volumeKg)}`}
        >
          <Text variant="label" color="textMuted">
            Volume
          </Text>
          <Mono variant="body">{formatWeight(volumeKg)}</Mono>
        </View>
        <View
          style={styles.stat}
          accessible
          accessibilityLabel={`${completedCount} de ${totalCount} séries concluídas`}
        >
          <Text variant="label" color="textMuted">
            Séries
          </Text>
          <Mono variant="body">
            {completedCount}/{totalCount}
          </Mono>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    gap: spacing.xxs,
  },
  finish: {
    paddingHorizontal: spacing.lg,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  stat: {
    flex: 1,
    gap: spacing.xxs,
  },
});
