import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { BarChart, type barDataItem } from 'react-native-gifted-charts';

import { Card, Text } from '@/components/ui';
import { chartTheme, spacing } from '@/theme';
import { formatCompactNumber, formatWeight } from '@/utils/format';

import type { DailyVolume } from '../logic/days';

export interface DailyVolumeChartProps {
  data: readonly DailyVolume[];
}

const EDGE = spacing.sm;

/**
 * Gráfico de barras do volume por dia (soma das sessões do dia). Na semana atual, hoje em azul e os
 * outros dias neutros; em semana passada não há dia a destacar, e todas ficam azuis.
 */
export function DailyVolumeChart({ data }: DailyVolumeChartProps) {
  const [width, setWidth] = useState(0);
  const hasToday = data.some((day) => day.isToday);
  const hasVolume = data.some((day) => day.volumeKg > 0);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  // Largura útil (sem o eixo Y) dividida em 7 colunas: 60% barra, 40% espaço.
  const plotWidth = Math.max(0, width - chartTheme.yAxisLabelWidth - EDGE * 2);
  const slot = data.length > 0 ? plotWidth / data.length : 0;
  const barWidth = Math.max(4, Math.floor(slot * 0.6));
  const gap = Math.max(2, Math.floor(slot - barWidth));

  const bars: barDataItem[] = data.map((day) => ({
    value: day.volumeKg,
    label: day.label,
    frontColor: day.isToday || !hasToday ? chartTheme.bar : chartTheme.barMuted,
  }));

  const summary = data
    .filter((day) => day.volumeKg > 0)
    .map((day) => `${day.label}: ${formatWeight(day.volumeKg)}`)
    .join(', ');

  return (
    <Card style={styles.card}>
      <Text variant="label" color="textMuted" accessibilityRole="header">
        Volume por dia
      </Text>
      {hasVolume ? (
        <View
          onLayout={onLayout}
          accessible
          accessibilityLabel={`Volume por dia. ${summary}`}
          testID="daily-volume-chart"
        >
          {width > 0 && (
            <BarChart
              data={bars}
              width={plotWidth}
              height={chartTheme.height}
              barWidth={barWidth}
              spacing={gap}
              initialSpacing={EDGE}
              endSpacing={EDGE}
              barBorderTopLeftRadius={4}
              barBorderTopRightRadius={4}
              noOfSections={3}
              yAxisLabelWidth={chartTheme.yAxisLabelWidth}
              yAxisTextStyle={chartTheme.axisText}
              xAxisLabelTextStyle={chartTheme.labelText}
              formatYLabel={(label) => formatCompactNumber(Number(label))}
              yAxisThickness={0}
              xAxisColor={chartTheme.axisColor}
              rulesColor={chartTheme.rulesColor}
              rulesType="solid"
              disableScroll
              disablePress
            />
          )}
        </View>
      ) : (
        <Text color="textMuted">Nenhum treino nesta semana.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
});
