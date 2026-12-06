import { StyleSheet, View } from 'react-native';
import { Trophy } from 'lucide-react-native';

import { Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDate, formatWeekday } from '@/utils/dates';
import { formatWeight } from '@/utils/format';

export interface ProgressRecordRowProps {
  /** `YYYY-MM-DD`. */
  date: string;
  weightKg: number;
  reps: number;
  /** Recorde no período (aproximado), em `amber`. */
  isRecord: boolean;
}

/** Linha da tabela do exercício: data, carga × repetições e o troféu do recorde. */
export function ProgressRecordRow({ date, weightKg, reps, isRecord }: ProgressRecordRowProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${formatDate(date)}: ${formatWeight(weightKg)} por ${reps} repetições${
        isRecord ? ', recorde' : ''
      }`}
    >
      <View style={styles.date}>
        <Text variant="bodyStrong">{formatDate(date)}</Text>
        <Text variant="caption" color="textMuted">
          {formatWeekday(date)}
        </Text>
      </View>
      {isRecord && <Trophy size={16} color={colors.amber} />}
      <Mono color={isRecord ? 'amber' : 'textMain'}>
        {formatWeight(weightKg)} × {reps}
      </Mono>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  date: {
    flex: 1,
    gap: spacing.xxs,
  },
});
