import { StyleSheet } from 'react-native';

import { Card, Text, TrendChart } from '@/components/ui';
import { spacing } from '@/theme';
import { formatDecimal, formatWeight } from '@/utils/format';

import type { WeightPoint } from '../logic/weightSeries';

export interface WeightChartCardProps {
  /** Em ordem cronológica. Com menos de 2 pontos, o card explica em vez de desenhar. */
  points: readonly WeightPoint[];
}

/** Evolução do peso (registros já carregados no histórico). */
export function WeightChartCard({ points }: WeightChartCardProps) {
  const first = points[0];
  const last = points.at(-1);

  return (
    <Card style={styles.card}>
      <Text variant="label" color="textMuted" accessibilityRole="header">
        Evolução
      </Text>
      {first && last && points.length >= 2 ? (
        <TrendChart
          testID="weight-chart"
          points={points.map((point) => ({ value: point.weightKg, label: point.label }))}
          formatValue={(value) => formatDecimal(value, 0)}
          accessibilityLabel={`Evolução do peso: de ${formatWeight(first.weightKg)} em ${first.label} a ${formatWeight(last.weightKg)} em ${last.label}`}
        />
      ) : (
        <Text color="textMuted">Registre o peso em dias diferentes para ver a evolução.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
});
