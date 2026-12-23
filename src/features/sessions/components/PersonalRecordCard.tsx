import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Trophy } from 'lucide-react-native';

import { Mono, Text } from '@/components/ui';
import { gradientDirection, radius, spacing, useTheme } from '@/theme';

import { formatLoad, type Load } from '../weightTypes';

export interface PersonalRecord extends Load {
  exerciseName: string;
  reps: number;
}

export interface PersonalRecordCardProps {
  records: readonly PersonalRecord[];
}

/** Recordes pessoais do treino, no único gradiente do app. */
export function PersonalRecordCard({ records }: PersonalRecordCardProps) {
  const { colors, gradients } = useTheme();

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={gradients.record}
        start={gradientDirection.start}
        end={gradientDirection.end}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <Trophy size={20} color={colors.onAccent} />
        <Text variant="heading" color="onAccent" accessibilityRole="header">
          {records.length === 1 ? 'Novo recorde pessoal' : `${records.length} recordes pessoais`}
        </Text>
      </View>
      {records.map((record, index) => (
        <View
          key={`${record.exerciseName}-${index}`}
          style={styles.record}
          accessible
          accessibilityLabel={`${record.exerciseName}: ${formatLoad(record)} por ${record.reps} repetições`}
        >
          <Text variant="bodyStrong" color="onAccent" style={styles.name} numberOfLines={1}>
            {record.exerciseName}
          </Text>
          <Mono variant="body" color="onAccent">
            {formatLoad(record)} × {record.reps}
          </Mono>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    flex: 1,
  },
});
