import { StyleSheet, View } from 'react-native';
import { Clock, Dumbbell, ListChecks, type LucideIcon } from 'lucide-react-native';

import { Button, Mono, Text } from '@/components/ui';
import { spacing, useColors, useThemedStyles, type Palette } from '@/theme';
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

const ICON_SIZE = 14;

function StatLabel({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.statLabel}>
      <Icon size={ICON_SIZE} color={colors.primaryText} />
      <Text variant="label" color="textMuted">
        {label}
      </Text>
    </View>
  );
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
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.header}>
      <View style={styles.top}>
        <View style={styles.title}>
          <Text variant="label" color="primaryText">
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
          <StatLabel icon={Clock} label="Duração" />
          <Mono variant="body">{formatDuration(elapsedSeconds)}</Mono>
        </View>
        <View
          style={styles.stat}
          accessible
          accessibilityLabel={`Volume ${formatWeight(volumeKg)}`}
        >
          <StatLabel icon={Dumbbell} label="Volume" />
          <Mono variant="body">{formatWeight(volumeKg)}</Mono>
        </View>
        <View
          style={styles.stat}
          accessible
          accessibilityLabel={`${completedCount} de ${totalCount} séries concluídas`}
        >
          <StatLabel icon={ListChecks} label="Séries" />
          <Mono variant="body">
            {completedCount}/{totalCount}
          </Mono>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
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
    statLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
  });
