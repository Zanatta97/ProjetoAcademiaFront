import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronDown, ChevronUp, Trophy } from 'lucide-react-native';

import { Badge, Card, Mono, Text } from '@/components/ui';
import type { WorkoutSessionResponse } from '@/features/sessions/types';
import { formatLoad } from '@/features/sessions/weightTypes';
import { SetTypeTag } from '@/features/workouts/components/SetTypeTag';
import { opacity, radius, spacing, useColors, useThemedStyles, type Palette } from '@/theme';
import { formatDate, formatTime, formatWeekday } from '@/utils/dates';
import { formatDuration, formatWeight } from '@/utils/format';

import type { ExerciseSetGroup } from '../logic/sessionHistory';

export interface SessionHistoryItemProps {
  session: WorkoutSessionResponse;
  /** Nome da ficha pelo cache das fichas; sem ele, "Treino". */
  workoutName: string;
  recordCount: number;
  expanded: boolean;
  /** Só usadas expandido. */
  groups: readonly ExerciseSetGroup[];
  onToggle: () => void;
}

const describeRecords = (count: number): string =>
  count === 1 ? '1 recorde' : `${count} recordes`;

/** Treino no histórico: data, ficha, duração, volume e PRs; tocar expande as séries por exercício. */
export function SessionHistoryItem({
  session,
  workoutName,
  recordCount,
  expanded,
  groups,
  onToggle,
}: SessionHistoryItemProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <Card style={styles.card} padded={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${workoutName}, ${formatWeekday(session.startedAt)}, ${formatDate(session.startedAt)}: ${formatDuration(session.durationSeconds)}, ${formatWeight(session.totalVolumeKg)}${
          recordCount > 0 ? `, ${describeRecords(recordCount)}` : ''
        }`}
        accessibilityHint={expanded ? 'Esconde as séries' : 'Mostra as séries'}
        onPress={onToggle}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <View style={styles.titleRow}>
          <View style={styles.texts}>
            <Text variant="heading" numberOfLines={1}>
              {workoutName}
            </Text>
            <Text variant="caption" color="textMuted">
              {formatWeekday(session.startedAt)}, {formatDate(session.startedAt)} ·{' '}
              {formatTime(session.startedAt)}
            </Text>
          </View>
          <Chevron size={20} color={colors.textMuted} />
        </View>
        <View style={styles.stats}>
          <Mono variant="small" color="textMuted">
            {formatDuration(session.durationSeconds)}
          </Mono>
          <Mono variant="small">{formatWeight(session.totalVolumeKg)}</Mono>
          {recordCount > 0 && (
            <Badge icon={Trophy} tone="amber" label={describeRecords(recordCount)} />
          )}
        </View>
      </Pressable>

      {expanded && (
        <View style={styles.detail} testID={`session-detail-${session.clientId}`}>
          {groups.map((group) => (
            <View key={group.exerciseId} style={styles.group}>
              <Text variant="bodyStrong">{group.exerciseName}</Text>
              {group.sets.map((set) => (
                <View
                  key={`${set.order}-${set.completedAt}`}
                  style={[styles.set, set.isPersonalRecord && styles.recordSet]}
                  accessible
                  accessibilityLabel={`${formatLoad(set)} por ${set.reps} repetições${
                    set.isPersonalRecord ? ', recorde pessoal' : ''
                  }${set.observations ? `. ${set.observations}` : ''}`}
                >
                  <View style={styles.setRow}>
                    <SetTypeTag setType={set.setType} />
                    <View style={styles.flex} />
                    {set.isPersonalRecord && <Trophy size={14} color={colors.amberText} />}
                    <Mono variant="small" color={set.isPersonalRecord ? 'amberText' : 'textMain'}>
                      {formatLoad(set)} × {set.reps}
                    </Mono>
                  </View>
                  {set.observations && (
                    <Text variant="caption" color="textMuted">
                      {set.observations}
                    </Text>
                  )}
                </View>
              ))}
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
      overflow: 'hidden',
    },
    header: {
      padding: spacing.lg,
      gap: spacing.sm,
    },
    pressed: {
      opacity: opacity.pressed,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    texts: {
      flex: 1,
      gap: spacing.xxs,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
    },
    detail: {
      gap: spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: colors.border,
      backgroundColor: colors.inset,
    },
    group: {
      gap: spacing.xs,
    },
    set: {
      gap: spacing.xxs,
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.sm,
    },
    setRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    recordSet: {
      backgroundColor: colors.amberSoft,
    },
    flex: {
      flex: 1,
    },
  });
