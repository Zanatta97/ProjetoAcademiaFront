import { ScrollView, StyleSheet } from 'react-native';

import { Chip } from '@/components/ui';
import { spacing } from '@/theme';

import { PERIODS, type PeriodId } from '../logic/periods';

export interface PeriodSelectorProps {
  value: PeriodId;
  onChange: (period: PeriodId) => void;
}

/** 4 semanas, 3 meses, 6 meses, 1 ano. */
export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel="Período"
    >
      {PERIODS.map((period) => (
        <Chip
          key={period.id}
          label={period.label}
          selected={period.id === value}
          onPress={() => onChange(period.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
  },
});
