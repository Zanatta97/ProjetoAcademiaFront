import { StyleSheet, View } from 'react-native';

import { Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDate, formatWeekday } from '@/utils/dates';
import { formatWeight } from '@/utils/format';

export interface WeightEntryRowProps {
  /** `YYYY-MM-DD`. */
  entryDate: string;
  weightKg: number;
  /** Peso do registro anterior (mais antigo), para mostrar a variação. */
  previousWeightKg?: number;
}

/** Linha do histórico de peso: data, dia da semana, peso e variação em relação ao anterior. */
export function WeightEntryRow({ entryDate, weightKg, previousWeightKg }: WeightEntryRowProps) {
  const delta =
    previousWeightKg === undefined ? null : Math.round((weightKg - previousWeightKg) * 100) / 100;

  return (
    <View style={styles.row} accessible>
      <View style={styles.date}>
        <Text variant="bodyStrong">{formatDate(entryDate)}</Text>
        <Text variant="caption" color="textMuted">
          {formatWeekday(entryDate)}
        </Text>
      </View>
      <View style={styles.values}>
        <Mono>{formatWeight(weightKg)}</Mono>
        {delta !== null && (
          <Mono variant="small" color="textMuted">
            {delta > 0 ? '+' : delta < 0 ? '−' : '±'}
            {formatWeight(Math.abs(delta))}
          </Mono>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  date: {
    flex: 1,
    gap: spacing.xxs,
  },
  values: {
    alignItems: 'flex-end',
    gap: spacing.xxs,
  },
});
